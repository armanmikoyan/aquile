// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EngineAsset } from "@/lib/media/types";

const engineSendMock = vi.hoisted(() => vi.fn());
const updateTagMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/engine/data", () => ({ engineSend: engineSendMock }));
vi.mock("next/cache", () => ({ updateTag: updateTagMock }));

import { loadFavoritePage } from "@/lib/media/actions";
import { setFavorite } from "./actions";

const ASSET = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function asset(id: string, overrides: Partial<EngineAsset> = {}): EngineAsset {
  return {
    id,
    kind: "image",
    origin: "generated",
    contentType: "image/jpeg",
    width: 1024,
    height: 1024,
    durationMs: null,
    aspectRatio: "1:1",
    createdAt: "2026-11-26T09:00:00.000Z",
    url: "https://example.com/file.jpg",
    ...overrides,
  };
}

describe("favorite actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    engineSendMock.mockResolvedValue({ ok: true, data: undefined });
  });

  it("likes an asset and refreshes every cached user-media read", async () => {
    await expect(setFavorite(ASSET, true)).resolves.toEqual({ ok: true });

    expect(engineSendMock).toHaveBeenCalledWith(`/api/v1/favorites/${ASSET}`, { method: "PUT" });
    expect(updateTagMock).toHaveBeenCalledWith("user-media");
  });

  it("unlikes an asset", async () => {
    await setFavorite(ASSET, false);

    expect(engineSendMock).toHaveBeenCalledWith(`/api/v1/favorites/${ASSET}`, { method: "DELETE" });
  });

  it("returns the engine message when the toggle fails", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 404, message: "Asset not found." });

    await expect(setFavorite(ASSET, true)).resolves.toEqual({ ok: false, message: "Asset not found." });
    expect(updateTagMock).not.toHaveBeenCalled();
  });

  it("loads one older page of liked assets", async () => {
    engineSendMock.mockResolvedValue({ ok: true, data: { assets: [asset("a")], nextCursor: "cursor-2" } });

    const result = await loadFavoritePage("cursor-1");

    expect(engineSendMock).toHaveBeenCalledWith("/api/v1/favorites?limit=20&cursor=cursor-1", {});
    expect(result).toEqual({
      ok: true,
      items: [
        expect.objectContaining({
          id: "a",
          assetId: "a",
          src: "https://example.com/file.jpg",
          fallbackSrc: "/api/media/a",
        }),
      ],
      nextCursor: "cursor-2",
    });
  });

  it("passes a page failure through", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 401, message: "Unauthorized." });

    await expect(loadFavoritePage("cursor-1")).resolves.toEqual({
      ok: false,
      status: 401,
      message: "Unauthorized.",
    });
  });
});
