// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const engineSendMock = vi.hoisted(() => vi.fn());
const updateTagMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/engine/data", () => ({ engineSend: engineSendMock }));
vi.mock("next/cache", () => ({ updateTag: updateTagMock }));

import { getAssetGeneration } from "./query";
import { removeAsset } from "./actions";

const ASSET = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

describe("media viewer actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("removes the asset and refreshes cached user media", async () => {
    engineSendMock.mockResolvedValue({ ok: true, data: undefined });

    await expect(removeAsset(ASSET)).resolves.toEqual({ ok: true });
    expect(engineSendMock).toHaveBeenCalledWith(`/api/v1/media/${ASSET}`, { method: "DELETE" });
    expect(updateTagMock).toHaveBeenCalledWith("user-media");
  });

  it("passes the engine message through", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 404, message: "Asset not found." });

    await expect(removeAsset(ASSET)).resolves.toEqual({ ok: false, message: "Asset not found." });
    expect(updateTagMock).not.toHaveBeenCalled();
  });

  it("loads the generation that produced an asset", async () => {
    const generation = { id: "g", prompt: "a lighthouse", modelId: "mdl_test", inputs: [] };

    engineSendMock.mockResolvedValue({ ok: true, data: { generation } });

    await expect(getAssetGeneration(ASSET)).resolves.toEqual(generation);
    expect(engineSendMock).toHaveBeenCalledWith(`/api/v1/generations/by-asset/${ASSET}`, {});
  });

  it("returns null when the asset has no generation", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 404, message: "Not found." });

    await expect(getAssetGeneration(ASSET)).resolves.toBeNull();
  });
});
