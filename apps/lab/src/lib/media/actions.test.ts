// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EngineAsset } from "@/lib/media/types";

const engineSendMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/engine/data", () => ({ engineSend: engineSendMock }));

import { loadMediaPage } from "./actions";

function asset(id: string, overrides: Partial<EngineAsset> = {}): EngineAsset {
  return {
    id,
    kind: "image",
    origin: "uploaded",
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

describe("loadMediaPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads one older library page and maps the assets", async () => {
    engineSendMock.mockResolvedValue({
      ok: true,
      data: { ownerId: "owner", assets: [asset("a"), asset("b", { url: null })], nextCursor: "cursor-2" },
    });

    const result = await loadMediaPage({ cursor: "cursor-1" });

    expect(engineSendMock).toHaveBeenCalledWith("/api/v1/media?limit=20&cursor=cursor-1", {});
    expect(result).toEqual({
      ok: true,
      ownerId: "owner",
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

  it("passes the engine's failure through", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 401, message: "Unauthorized." });

    await expect(loadMediaPage({ cursor: "cursor-1" })).resolves.toEqual({
      ok: false,
      status: 401,
      message: "Unauthorized.",
    });
  });
});
