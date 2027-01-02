import { describe, expect, it } from "vitest";
import type { MediaAsset } from "./types";
import {
  canView,
  fitsUploadLimit,
  mapAssetRow,
  mediaType,
  objectLocation,
  parseMediaListQuery,
  parseUploadRequest,
  storageKey,
  toAssetView,
  uploadLimitMessage,
} from "./utils";

const asset: MediaAsset = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  ownerUserId: "11111111-1111-4111-8111-111111111111",
  kind: "image",
  origin: "uploaded",
  contentType: "image/png",
  sizeBytes: 2048,
  storageKey: "11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png",
  width: null,
  height: null,
  durationMs: null,
  aspectRatio: null,
  completedAt: null,
  createdAt: "2026-11-26T09:00:00.000Z",
};

describe("mediaType", () => {
  it("maps an accepted content type to its kind and extension", () => {
    expect(mediaType("video/quicktime")).toEqual({ contentType: "video/quicktime", kind: "video", extension: "mov" });
  });

  it("ignores case and parameters", () => {
    expect(mediaType("Video/WebM; codecs=vp9")?.contentType).toBe("video/webm");
  });

  it("rejects anything outside the list", () => {
    expect(mediaType("image/svg+xml")).toBeNull();
    expect(mediaType("application/pdf")).toBeNull();
    expect(mediaType("")).toBeNull();
  });
});

describe("storageKey", () => {
  it("puts the asset in its owner's folder under its own id", () => {
    expect(storageKey("user-1", "asset-1", "png")).toBe("development/user-1/asset-1.png");
  });
});

describe("upload limits", () => {
  it("allows up to each kind's cap and nothing empty", () => {
    expect(fitsUploadLimit("image", 20 * 1024 * 1024)).toBe(true);
    expect(fitsUploadLimit("image", 20 * 1024 * 1024 + 1)).toBe(false);
    expect(fitsUploadLimit("video", 50 * 1024 * 1024)).toBe(true);
    expect(fitsUploadLimit("audio", 0)).toBe(false);
  });

  it("states the cap in megabytes", () => {
    expect(uploadLimitMessage("video")).toBe("A video upload can be up to 50 MB.");
  });
});

describe("parseMediaListQuery", () => {
  it("accepts a page with optional kind and origin filters", () => {
    expect(parseMediaListQuery({ limit: "15", kind: "video", origin: "generated" })).toEqual({
      ok: true,
      value: { limit: 15, cursor: null, kind: "video", origin: "generated" },
    });
    expect(parseMediaListQuery({})).toEqual({
      ok: true,
      value: { limit: 20, cursor: null, kind: null, origin: null },
    });
  });

  it("rejects the retired flag instead of returning unrelated assets", () => {
    expect(parseMediaListQuery({ favorite: "true" }).ok).toBe(false);
  });

  it("rejects an unknown kind or origin", () => {
    expect(parseMediaListQuery({ kind: "document" }).ok).toBe(false);
    expect(parseMediaListQuery({ origin: "seeded" }).ok).toBe(false);
  });
});

describe("parseUploadRequest", () => {
  it("accepts a content type and a whole byte count", () => {
    expect(parseUploadRequest({ contentType: "image/png", sizeBytes: 2048, name: "ignored.png" })).toEqual({
      ok: true,
      value: { contentType: "image/png", sizeBytes: 2048 },
    });
  });

  it.each([undefined, null, [], { sizeBytes: 10 }, { contentType: " ", sizeBytes: 10 }])(
    "rejects a body without a content type: %j",
    (body) => {
      expect(parseUploadRequest(body).ok).toBe(false);
    },
  );

  it.each([0, -1, 1.5, "2048", null])("rejects a size of %j", (sizeBytes) => {
    expect(parseUploadRequest({ contentType: "image/png", sizeBytes }).ok).toBe(false);
  });
});

describe("mapAssetRow", () => {
  it("carries the generation that produced the asset", () => {
    const generation = {
      id: "gggggggg-gggg-4ggg-8ggg-gggggggggggg",
      prompt: "Use @Image 1",
      modelId: "mdl_test",
      inputs: [{ assetId: asset.id, role: "reference_image", kind: "image" as const }],
    };

    expect(
      mapAssetRow({
        id: asset.id,
        owner_user_id: null,
        kind: "image",
        origin: "generated",
        content_type: "image/png",
        size_bytes: "2048",
        storage_key: "shared/frame.png",
        width: null,
        height: null,
        duration_ms: null,
        aspect_ratio: null,
        completed_at: null,
        created_at: "2026-11-26T09:00:00.000Z",
        generation,
      }),
    ).toMatchObject({ generation });
  });

  it("converts bigint strings, dates and technical metadata", () => {
    expect(
      mapAssetRow({
        id: asset.id,
        owner_user_id: null,
        kind: "video",
        origin: "generated",
        content_type: "video/mp4",
        size_bytes: "52428800",
        storage_key: "shared/clip.mp4",
        width: 1080,
        height: 1920,
        duration_ms: 15000,
        aspect_ratio: "9:16",
        completed_at: new Date("2026-11-26T09:05:00.000Z"),
        created_at: "2026-11-26T09:00:00.000Z",
      }),
    ).toMatchObject({
      ownerUserId: null,
      sizeBytes: 52_428_800,
      width: 1080,
      height: 1920,
      durationMs: 15000,
      aspectRatio: "9:16",
      completedAt: "2026-11-26T09:05:00.000Z",
    });
  });
});

describe("toAssetView", () => {
  it("shows a pending upload without a URL and hides the storage key", () => {
    const view = toAssetView(asset);

    expect(view).toMatchObject({ status: "pending", url: null, urlExpiresAt: null });
    expect(view).not.toHaveProperty("storageKey");
    expect(view).not.toHaveProperty("ownerUserId");
    expect(view.generation).toBeNull();
  });

  it("shows a ready asset with its signed URL and dimensions", () => {
    const download = { url: "https://storage.test/signed", expiresAt: "2026-11-26T09:10:00.000Z" };

    expect(
      toAssetView(
        { ...asset, width: 1080, height: 1920, aspectRatio: "9:16", completedAt: "2026-11-26T09:05:00.000Z" },
        download,
      ),
    ).toMatchObject({
      status: "ready",
      width: 1080,
      height: 1920,
      aspectRatio: "9:16",
      url: download.url,
      urlExpiresAt: download.expiresAt,
      generation: null,
    });
  });
});

describe("canView", () => {
  it("lets the owner and everyone for shared assets, nobody else", () => {
    expect(canView(asset, asset.ownerUserId ?? "")).toBe(true);
    expect(canView({ ...asset, ownerUserId: null }, "someone")).toBe(true);
    expect(canView(asset, "22222222-2222-4222-8222-222222222222")).toBe(false);
  });
});

describe("objectLocation", () => {
  it("puts owned assets in the media bucket and shared ones in the static bucket", () => {
    expect(objectLocation(asset)).toEqual({ bucket: "media", key: asset.storageKey });
    expect(objectLocation({ ...asset, ownerUserId: null })).toEqual({ bucket: "static", key: asset.storageKey });
  });
});
