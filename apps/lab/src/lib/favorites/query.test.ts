// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const engineUserMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/engine/data", () => ({ engineUser: engineUserMock }));

import { favoritesPath, getFavoriteIds, getFavorites } from "./query";

beforeEach(() => {
  engineUserMock.mockReset();
});

describe("favorites queries", () => {
  it("builds the favorites path with an optional cursor", () => {
    expect(favoritesPath()).toBe("/api/v1/favorites?limit=20");
    expect(favoritesPath("next")).toBe("/api/v1/favorites?limit=20&cursor=next");
  });

  it("loads a favorites page and falls back to no ids", async () => {
    engineUserMock.mockResolvedValueOnce({ assets: [], nextCursor: null, total: 0 });
    await expect(getFavorites("cursor-1")).resolves.toEqual({ assets: [], nextCursor: null, total: 0 });
    expect(engineUserMock).toHaveBeenLastCalledWith("/api/v1/favorites?limit=20&cursor=cursor-1");

    engineUserMock.mockResolvedValueOnce({ ids: ["a", "b"] });
    await expect(getFavoriteIds(["a", "b"])).resolves.toEqual(["a", "b"]);

    engineUserMock.mockResolvedValueOnce(null);
    await expect(getFavoriteIds(["a", "b"])).resolves.toEqual([]);
  });
});
