import { clearPreviewUrls } from "./preview";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MediaAsset } from "./types";

const repositoryMock = vi.hoisted(() => ({
  insert: vi.fn(),
  findById: vi.fn(),
  listForOwner: vi.fn(),
  findOwnedReady: vi.fn(),
  findSharedReady: vi.fn(),
  markCompleted: vi.fn(),
  findAbandoned: vi.fn(),
  deletePending: vi.fn(),
  deleteOwned: vi.fn(),
  setFavorite: vi.fn(),
}));

const storageMock = vi.hoisted(() => ({
  putObject: vi.fn(),
  headObject: vi.fn(),
  deleteObject: vi.fn(),
  presignPutObject: vi.fn(),
  presignGetObject: vi.fn(),
  publicObjectUrl: vi.fn(),
}));

vi.mock("./repository", () => repositoryMock);
vi.mock("@/infra/storage", () => storageMock);
vi.mock("@/infra/logger", () => ({ logger: { warn: vi.fn() } }));

import * as service from "./service";

const OWNER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const ASSET_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const MB = 1024 * 1024;

const pending: MediaAsset = {
  id: ASSET_ID,
  ownerUserId: OWNER,
  kind: "image",
  origin: "uploaded",
  contentType: "image/png",
  sizeBytes: 2048,
  storageKey: `${OWNER}/${ASSET_ID}.png`,
  width: null,
  height: null,
  durationMs: null,
  aspectRatio: null,
  favorite: false,
  completedAt: null,
  createdAt: "2026-11-26T09:00:00.000Z",
};

const ready: MediaAsset = { ...pending, completedAt: "2026-11-26T09:05:00.000Z" };

describe("media service", () => {
  beforeEach(() => {
    clearPreviewUrls();
    vi.clearAllMocks();
    storageMock.deleteObject.mockReset();
    storageMock.publicObjectUrl.mockReset();
    storageMock.presignPutObject.mockResolvedValue("https://storage.test/upload?sig=u");
    storageMock.presignGetObject.mockImplementation(async ({ key }) => `https://storage.test/${key}?sig=d`);
    repositoryMock.insert.mockImplementation(async (asset, completed = false) => ({
      ...asset,
      width: null,
      height: null,
      durationMs: null,
      aspectRatio: null,
      favorite: false,
      completedAt: completed ? ready.completedAt : null,
      createdAt: pending.createdAt,
    }));
  });

  it("shares a preview URL across authorized reads and rotates it before expiry", async () => {
    vi.useFakeTimers();
    try {
      repositoryMock.findById.mockResolvedValue(ready);
      await Promise.all([service.getAsset(OWNER, ASSET_ID), service.getAsset(OWNER, ASSET_ID)]);
      await expect(service.getAsset(OTHER, ASSET_ID)).rejects.toThrow();
      expect(storageMock.presignGetObject).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(245000);
      await service.getAsset(OWNER, ASSET_ID);
      expect(storageMock.presignGetObject).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
  describe("registerOutput", () => {
    it("stores the file under its owner and records a ready asset", async () => {
      const body = Buffer.from("frame");

      const asset = await service.registerOutput(OWNER, { contentType: "image/png", body });
      const [{ bucket, key, body: stored, contentType }] = storageMock.putObject.mock.calls[0];

      expect([bucket, stored, contentType]).toEqual(["media", body, "image/png"]);
      expect(key).toMatch(new RegExp(`^${OWNER}/[0-9a-f-]{36}\\.png$`));
      expect(repositoryMock.insert).toHaveBeenCalledWith(
        expect.objectContaining({ ownerUserId: OWNER, sizeBytes: body.length, storageKey: key }),
        true,
      );
      expect(asset).toMatchObject({ status: "ready", kind: "image" });
    });

    it("rejects an output type the bucket does not accept", async () => {
      await expect(
        service.registerOutput(OWNER, { contentType: "application/pdf", body: Buffer.from("x") }),
      ).rejects.toMatchObject({ status: 415 });
      expect(storageMock.putObject).not.toHaveBeenCalled();
    });
  });

  describe("requestUpload", () => {
    it("signs an upload of the exact type and size under the owner's folder", async () => {
      const ticket = await service.requestUpload(OWNER, { contentType: "image/png", sizeBytes: 2048 });
      const [{ bucket, key, contentType, contentLength, expiresIn }] = storageMock.presignPutObject.mock.calls[0];

      expect({ bucket, contentType, contentLength, expiresIn }).toEqual({
        bucket: "media",
        contentType: "image/png",
        contentLength: 2048,
        expiresIn: 900,
      });
      expect(key).toMatch(new RegExp(`^${OWNER}/[0-9a-f-]{36}\\.png$`));
      expect(repositoryMock.insert).toHaveBeenCalledWith(
        expect.objectContaining({ ownerUserId: OWNER, kind: "image", storageKey: key }),
      );
      expect(ticket.asset).toMatchObject({ status: "pending", url: null });
      expect(ticket.upload).toEqual({
        url: "https://storage.test/upload?sig=u",
        method: "PUT",
        headers: { "content-type": "image/png" },
      });
    });

    it("rejects an unsupported type with 415 before signing", async () => {
      await expect(service.requestUpload(OWNER, { contentType: "image/svg+xml", sizeBytes: 10 })).rejects.toMatchObject(
        { status: 415 },
      );
      expect(storageMock.presignPutObject).not.toHaveBeenCalled();
    });

    it("rejects a file above its kind's limit with 413 before signing", async () => {
      await expect(
        service.requestUpload(OWNER, { contentType: "image/png", sizeBytes: 20 * MB + 1 }),
      ).rejects.toMatchObject({ status: 413 });
      expect(storageMock.presignPutObject).not.toHaveBeenCalled();
      expect(repositoryMock.insert).not.toHaveBeenCalled();
    });

    it("allows a larger video than image", async () => {
      await service.requestUpload(OWNER, { contentType: "video/mp4", sizeBytes: 50 * MB });

      expect(repositoryMock.insert).toHaveBeenCalledWith(expect.objectContaining({ kind: "video" }));
    });
  });

  describe("completeUpload", () => {
    it("records the stored size and returns a signed download", async () => {
      repositoryMock.findById.mockResolvedValue(pending);
      storageMock.headObject.mockResolvedValue({ contentLength: 4096, contentType: "image/png" });
      repositoryMock.markCompleted.mockResolvedValue({ ...ready, sizeBytes: 4096 });

      const asset = await service.completeUpload(OWNER, ASSET_ID);

      expect(storageMock.headObject).toHaveBeenCalledWith({ bucket: "media", key: pending.storageKey });
      expect(repositoryMock.markCompleted).toHaveBeenCalledWith(ASSET_ID, 4096);
      expect(storageMock.presignGetObject).toHaveBeenCalledWith({
        bucket: "media",
        key: pending.storageKey,
        expiresIn: 300,
      });
      expect(asset).toMatchObject({
        status: "ready",
        sizeBytes: 4096,
        url: `https://storage.test/${pending.storageKey}?sig=d`,
      });
    });

    it("returns 404 for another user's asset and never reads storage", async () => {
      repositoryMock.findById.mockResolvedValue(pending);

      await expect(service.completeUpload(OTHER, ASSET_ID)).rejects.toMatchObject({ status: 404 });
      expect(storageMock.headObject).not.toHaveBeenCalled();
    });

    it("returns 404 for a malformed id without querying", async () => {
      await expect(service.completeUpload(OWNER, "not-a-uuid")).rejects.toMatchObject({ status: 404 });
      expect(repositoryMock.findById).not.toHaveBeenCalled();
    });

    it("returns 409 while the file is not in storage yet", async () => {
      repositoryMock.findById.mockResolvedValue(pending);
      storageMock.headObject.mockResolvedValue(null);

      await expect(service.completeUpload(OWNER, ASSET_ID)).rejects.toMatchObject({ status: 409 });
      expect(repositoryMock.markCompleted).not.toHaveBeenCalled();
    });

    it("removes a stored file whose type differs from the one signed for", async () => {
      repositoryMock.findById.mockResolvedValue(pending);
      storageMock.headObject.mockResolvedValue({ contentLength: 4096, contentType: "image/jpeg" });

      await expect(service.completeUpload(OWNER, ASSET_ID)).rejects.toMatchObject({ status: 422 });
      expect(storageMock.deleteObject).toHaveBeenCalledWith({ bucket: "media", key: pending.storageKey });
      expect(repositoryMock.markCompleted).not.toHaveBeenCalled();
    });

    it("removes a stored file above the kind's limit", async () => {
      repositoryMock.findById.mockResolvedValue(pending);
      storageMock.headObject.mockResolvedValue({ contentLength: 20 * MB + 1, contentType: "image/png" });

      await expect(service.completeUpload(OWNER, ASSET_ID)).rejects.toMatchObject({ status: 422 });
      expect(storageMock.deleteObject).toHaveBeenCalled();
    });

    it("is idempotent once complete", async () => {
      repositoryMock.findById.mockResolvedValue(ready);

      await expect(service.completeUpload(OWNER, ASSET_ID)).resolves.toMatchObject({ status: "ready" });
      expect(storageMock.headObject).not.toHaveBeenCalled();
      expect(repositoryMock.markCompleted).not.toHaveBeenCalled();
    });
  });

  describe("setFavorite", () => {
    it("saves or clears the flag on the owner's ready asset", async () => {
      repositoryMock.findById.mockResolvedValue(ready);

      await service.setFavorite(OWNER, ASSET_ID, true);
      await service.setFavorite(OWNER, ASSET_ID, false);

      expect(repositoryMock.setFavorite).toHaveBeenNthCalledWith(1, ASSET_ID, true);
      expect(repositoryMock.setFavorite).toHaveBeenNthCalledWith(2, ASSET_ID, false);
    });

    it("rejects a pending asset when saving", async () => {
      repositoryMock.findById.mockResolvedValue(pending);

      await expect(service.setFavorite(OWNER, ASSET_ID, true)).rejects.toMatchObject({ status: 422 });
      expect(repositoryMock.setFavorite).not.toHaveBeenCalled();
    });

    it("rejects another user's asset and a malformed id", async () => {
      repositoryMock.findById.mockResolvedValue(ready);

      await expect(service.setFavorite(OTHER, ASSET_ID, true)).rejects.toMatchObject({ status: 404 });
      await expect(service.setFavorite(OWNER, "not-a-uuid", true)).rejects.toMatchObject({ status: 404 });
      expect(repositoryMock.setFavorite).not.toHaveBeenCalled();
    });
  });

  describe("deleteOwnedAsset", () => {
    it("removes the owner's asset row and then its object", async () => {
      repositoryMock.findById.mockResolvedValue(ready);

      await service.deleteOwnedAsset(OWNER, ASSET_ID);

      expect(repositoryMock.deleteOwned).toHaveBeenCalledWith(ASSET_ID, OWNER);
      expect(storageMock.deleteObject).toHaveBeenCalledWith({ bucket: "media", key: pending.storageKey });
    });

    it("ignores an unknown asset or another user's asset", async () => {
      repositoryMock.findById.mockResolvedValue({ ...ready, ownerUserId: OTHER });

      await service.deleteOwnedAsset(OWNER, ASSET_ID);
      await service.deleteOwnedAsset(OWNER, "not-a-uuid");

      expect(repositoryMock.deleteOwned).not.toHaveBeenCalled();
      expect(storageMock.deleteObject).not.toHaveBeenCalled();
    });

    it("keeps the removal when the stored object cannot be deleted", async () => {
      repositoryMock.findById.mockResolvedValue(ready);
      storageMock.deleteObject.mockRejectedValue(new Error("storage down"));

      await expect(service.deleteOwnedAsset(OWNER, ASSET_ID)).resolves.toBeUndefined();

      expect(repositoryMock.deleteOwned).toHaveBeenCalledWith(ASSET_ID, OWNER);
    });
  });

  describe("getAsset", () => {
    it("signs a short-lived URL for the owner", async () => {
      repositoryMock.findById.mockResolvedValue(ready);

      const asset = await service.getAsset(OWNER, ASSET_ID);

      expect(asset.url).toBe(`https://storage.test/${pending.storageKey}?sig=d`);
      expect(Date.parse(asset.urlExpiresAt ?? "") - Date.now()).toBeLessThanOrEqual(300_000);
    });

    it("signs the reference inputs embedded in the asset's generation", async () => {
      const inputId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
      const input: MediaAsset = { ...ready, id: inputId, kind: "video", contentType: "video/mp4" };

      repositoryMock.findById.mockResolvedValue({
        ...ready,
        generation: {
          id: "gggggggg-gggg-4ggg-8ggg-gggggggggggg",
          prompt: "Use @Video 1",
          modelId: "model",
          inputs: [{ assetId: inputId, role: "source_video", kind: "video" }],
        },
      });
      repositoryMock.findOwnedReady.mockResolvedValue([input]);

      const asset = await service.getAsset(OWNER, ASSET_ID);

      expect(repositoryMock.findOwnedReady).toHaveBeenCalledWith(OWNER, [inputId]);
      expect(asset.generation?.inputs[0]?.url).toBe(`https://storage.test/${input.storageKey}?sig=d`);
    });

    it("returns 404 for another user's asset without signing", async () => {
      repositoryMock.findById.mockResolvedValue(ready);

      await expect(service.getAsset(OTHER, ASSET_ID)).rejects.toMatchObject({ status: 404 });
      expect(storageMock.presignGetObject).not.toHaveBeenCalled();
    });

    it("lets anyone signed in read a shared asset, from the static bucket", async () => {
      repositoryMock.findById.mockResolvedValue({ ...ready, ownerUserId: null });

      await expect(service.getAsset(OTHER, ASSET_ID)).resolves.toMatchObject({ status: "ready" });
      expect(storageMock.presignGetObject).toHaveBeenCalledWith(expect.objectContaining({ bucket: "static" }));
    });

    it("gives a shared asset its permanent public URL, unsigned, when the bucket has one", async () => {
      repositoryMock.findById.mockResolvedValue({ ...ready, ownerUserId: null });
      storageMock.publicObjectUrl.mockReturnValueOnce(`https://static.test/${ready.storageKey}`);

      await expect(service.getAsset(OTHER, ASSET_ID)).resolves.toMatchObject({
        url: `https://static.test/${ready.storageKey}`,
        urlExpiresAt: null,
      });
      expect(storageMock.presignGetObject).not.toHaveBeenCalled();
    });

    it("shows the owner a pending upload without a URL", async () => {
      repositoryMock.findById.mockResolvedValue(pending);

      await expect(service.getAsset(OWNER, ASSET_ID)).resolves.toMatchObject({ status: "pending", url: null });
      expect(storageMock.presignGetObject).not.toHaveBeenCalled();
    });

    it("returns 404 for a missing asset", async () => {
      repositoryMock.findById.mockResolvedValue(null);

      await expect(service.getAsset(OWNER, ASSET_ID)).rejects.toMatchObject({ status: 404 });
    });
  });

  describe("getDownload", () => {
    it("signs the owner's ready asset as an attachment", async () => {
      repositoryMock.findById.mockResolvedValue(ready);

      const asset = await service.getDownload(OWNER, ASSET_ID);

      expect(storageMock.presignGetObject).toHaveBeenCalledWith({
        bucket: "media",
        key: pending.storageKey,
        expiresIn: 300,
        responseContentDisposition: `attachment; filename="wildscape-${ASSET_ID}.png"`,
      });
      expect(asset.url).toBe(`https://storage.test/${pending.storageKey}?sig=d`);
    });

    it("presigns shared assets with the attachment header even when they have a public URL", async () => {
      repositoryMock.findById.mockResolvedValue({ ...ready, ownerUserId: null });
      storageMock.publicObjectUrl.mockReturnValue(`https://static.test/${ready.storageKey}`);

      await service.getDownload(OTHER, ASSET_ID);

      expect(storageMock.presignGetObject).toHaveBeenCalledWith(
        expect.objectContaining({
          bucket: "static",
          responseContentDisposition: expect.stringContaining("attachment;"),
        }),
      );
    });

    it("rejects another user's, missing, malformed and pending assets without signing", async () => {
      repositoryMock.findById.mockResolvedValue(ready);
      await expect(service.getDownload(OTHER, ASSET_ID)).rejects.toMatchObject({ status: 404 });

      repositoryMock.findById.mockResolvedValue(null);
      await expect(service.getDownload(OWNER, ASSET_ID)).rejects.toMatchObject({ status: 404 });
      await expect(service.getDownload(OWNER, "not-a-uuid")).rejects.toMatchObject({ status: 404 });

      repositoryMock.findById.mockResolvedValue(pending);
      await expect(service.getDownload(OWNER, ASSET_ID)).rejects.toMatchObject({ status: 422 });
      expect(storageMock.presignGetObject).not.toHaveBeenCalled();
    });
  });

  describe("listAssets", () => {
    it("returns a signed page of the owner's ready assets", async () => {
      const older: MediaAsset = { ...ready, id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" };
      repositoryMock.listForOwner.mockResolvedValue([ready, older]);

      const page = await service.listAssets(OWNER, {
        limit: 1,
        cursor: null,
        kind: null,
        origin: null,
        favorite: null,
      });

      expect(repositoryMock.listForOwner).toHaveBeenCalledWith(OWNER, 2, null, null, null, null);
      expect(page).toEqual({
        assets: [expect.objectContaining({ id: ASSET_ID, url: `https://storage.test/${pending.storageKey}?sig=d` })],
        nextCursor: ASSET_ID,
      });
    });
  });

  describe("getSharedAssets", () => {
    const shared: MediaAsset = {
      ...ready,
      ownerUserId: null,
      kind: "video",
      contentType: "video/mp4",
      storageKey: `shared/${ASSET_ID}.mp4`,
      width: 1080,
      height: 1920,
      aspectRatio: "9:16",
    };

    it("signs every ready shared asset from the static bucket with the requested TTL", async () => {
      repositoryMock.findSharedReady.mockResolvedValue([shared]);

      const assets = await service.getSharedAssets([ASSET_ID, ASSET_ID, "not-a-uuid"], 518_400);

      expect(repositoryMock.findSharedReady).toHaveBeenCalledWith([ASSET_ID]);
      expect(storageMock.presignGetObject).toHaveBeenCalledWith({
        bucket: "static",
        key: shared.storageKey,
        expiresIn: 518_400,
      });
      expect(assets).toEqual([
        expect.objectContaining({
          id: ASSET_ID,
          status: "ready",
          aspectRatio: "9:16",
          url: `https://storage.test/${shared.storageKey}?sig=d`,
        }),
      ]);
    });

    it("skips the database and Storage when no id is valid", async () => {
      await expect(service.getSharedAssets(["nope"])).resolves.toEqual([]);
      expect(repositoryMock.findSharedReady).not.toHaveBeenCalled();
      expect(storageMock.presignGetObject).not.toHaveBeenCalled();
    });
  });

  describe("sweepAbandonedUploads", () => {
    it("deletes each abandoned upload's object, then its row", async () => {
      repositoryMock.findAbandoned.mockResolvedValue([pending]);

      await expect(service.sweepAbandonedUploads()).resolves.toBe(1);

      expect(repositoryMock.findAbandoned).toHaveBeenCalledWith(4500, 100);
      expect(storageMock.deleteObject).toHaveBeenCalledWith({ bucket: "media", key: pending.storageKey });
      expect(repositoryMock.deletePending).toHaveBeenCalledWith(ASSET_ID);
      expect(storageMock.deleteObject.mock.invocationCallOrder[0]).toBeLessThan(
        repositoryMock.deletePending.mock.invocationCallOrder[0],
      );
    });

    it("keeps the row when the object could not be deleted, so the next pass retries", async () => {
      repositoryMock.findAbandoned.mockResolvedValue([pending]);
      storageMock.deleteObject.mockRejectedValueOnce(new Error("R2 down"));

      await expect(service.sweepAbandonedUploads()).rejects.toThrow("R2 down");
      expect(repositoryMock.deletePending).not.toHaveBeenCalled();
    });
  });
});
