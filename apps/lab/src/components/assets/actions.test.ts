// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EngineAsset } from "@/lib/media/types";

const engineSendMock = vi.hoisted(() => vi.fn());
const updateTagMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/engine/data", () => ({ engineSend: engineSendMock }));
vi.mock("next/cache", () => ({ updateTag: updateTagMock }));

import { completeAssetUpload, requestAssetUpload } from "./actions";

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

describe("asset upload actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requests a signed upload for the file type and size", async () => {
    engineSendMock.mockResolvedValue({ ok: true, data: ticket });

    await expect(requestAssetUpload("image/png", 1024)).resolves.toEqual({ ok: true, ticket });
    expect(engineSendMock).toHaveBeenCalledWith("/api/v1/media/uploads", {
      method: "POST",
      body: { contentType: "image/png", sizeBytes: 1024 },
    });
  });

  it("passes a signed upload failure through", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 415, message: "Unsupported file." });

    await expect(requestAssetUpload("text/plain", 10)).resolves.toEqual({
      ok: false,
      message: "Unsupported file.",
    });
  });

  it("completes an upload and expires cached user media", async () => {
    engineSendMock.mockResolvedValue({ ok: true, data: { asset } });

    await expect(completeAssetUpload(asset.id)).resolves.toEqual({ ok: true, asset });
    expect(engineSendMock).toHaveBeenCalledWith(`/api/v1/media/uploads/${asset.id}/completion`, { method: "PUT" });
    expect(updateTagMock).toHaveBeenCalledWith("user-media");
  });

  it("does not expire cached media when the upload cannot be completed", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 409, message: "Not uploaded." });

    await expect(completeAssetUpload(asset.id)).resolves.toEqual({ ok: false, message: "Not uploaded." });
    expect(updateTagMock).not.toHaveBeenCalled();
  });
});
