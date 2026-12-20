// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EngineAsset } from "@/lib/media/types";

const requestAssetUploadMock = vi.hoisted(() => vi.fn());
const completeAssetUploadMock = vi.hoisted(() => vi.fn());
const fetchMock = vi.hoisted(() => vi.fn());

vi.mock("./actions", () => ({
  requestAssetUpload: requestAssetUploadMock,
  completeAssetUpload: completeAssetUploadMock,
}));
vi.stubGlobal("fetch", fetchMock);

import { uploadAssetFile } from "./upload";

const file = new File(["image"], "frame.png", { type: "image/png" });

const asset: EngineAsset = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  kind: "image",
  origin: "uploaded",
  contentType: "image/png",
  width: 1024,
  height: 1024,
  durationMs: null,
  aspectRatio: "1:1",
  createdAt: "2026-12-08T12:00:00.000Z",
  url: "https://r2.test/uploads/a.png",
};

const ticket = {
  asset,
  upload: { url: "https://r2.test/upload?sig=1", method: "PUT" as const, headers: { "content-type": "image/png" } },
};

describe("uploadAssetFile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requestAssetUploadMock.mockResolvedValue({ ok: true, ticket });
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
    completeAssetUploadMock.mockResolvedValue({ ok: true, asset });
  });

  it("uploads to the signed URL and returns the completed asset", async () => {
    const result = await uploadAssetFile(file);

    expect(result).toMatchObject({ ok: true, item: { id: asset.id, kind: "image", origin: "uploaded" } });
    expect(fetchMock).toHaveBeenCalledWith(ticket.upload.url, {
      method: "PUT",
      headers: ticket.upload.headers,
      body: file,
    });
    expect(completeAssetUploadMock).toHaveBeenCalledWith(asset.id);
  });

  it("stops when the signed upload fails", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }));

    await expect(uploadAssetFile(file)).resolves.toEqual({
      ok: false,
      message: "The file could not be uploaded.",
    });
    expect(completeAssetUploadMock).not.toHaveBeenCalled();
  });

  it("passes a signing failure through", async () => {
    requestAssetUploadMock.mockResolvedValue({ ok: false, message: "Too large." });

    await expect(uploadAssetFile(file)).resolves.toEqual({ ok: false, message: "Too large." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes a completion failure through", async () => {
    completeAssetUploadMock.mockResolvedValue({ ok: false, message: "Not ready." });

    await expect(uploadAssetFile(file)).resolves.toEqual({ ok: false, message: "Not ready." });
  });

  it("fails when the completed asset still has no URL", async () => {
    completeAssetUploadMock.mockResolvedValue({ ok: true, asset: { ...asset, url: null } });

    await expect(uploadAssetFile(file)).resolves.toEqual({
      ok: false,
      message: "The uploaded asset is not ready yet.",
    });
  });

  it("fails when the network request throws", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(uploadAssetFile(file)).resolves.toEqual({
      ok: false,
      message: "The file could not be uploaded.",
    });
  });
});
