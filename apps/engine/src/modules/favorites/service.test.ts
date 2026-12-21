import { beforeEach, describe, expect, it, vi } from "vitest";

const repositoryMock = vi.hoisted(() => ({
  add: vi.fn(),
  remove: vi.fn(),
  listForUser: vi.fn(),
  listIdsForUser: vi.fn(),
}));

const mediaMock = vi.hoisted(() => ({
  getVisibleAsset: vi.fn(),
  getVisibleAssets: vi.fn(),
}));

vi.mock("./repository", () => repositoryMock);
vi.mock("@/modules/media", () => ({ media: mediaMock }));

import * as service from "./service";

const USER = "11111111-1111-4111-8111-111111111111";
const FIRST = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SECOND = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const THIRD = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

function favorite(assetId: string, createdAt = "2026-11-26T09:00:00.000Z") {
  return { userId: USER, assetId, createdAt };
}

describe("favorites service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns one page of liked assets in favorite order", async () => {
    repositoryMock.listForUser.mockResolvedValue([favorite(FIRST), favorite(SECOND), favorite(THIRD)]);
    mediaMock.getVisibleAssets.mockResolvedValue([
      { id: SECOND, url: "https://cdn.test/second.jpg" },
      { id: FIRST, url: "https://cdn.test/first.jpg" },
    ]);

    const page = await service.listFavorites(USER, { limit: 2, cursor: null });

    expect(repositoryMock.listForUser).toHaveBeenCalledWith(USER, 3, null);
    expect(mediaMock.getVisibleAssets).toHaveBeenCalledWith(USER, [FIRST, SECOND]);
    expect(page.nextCursor).toBe(SECOND);
    expect(page.assets.map((asset) => asset.id)).toEqual([FIRST, SECOND]);
  });

  it("lists every liked asset id for the board", async () => {
    repositoryMock.listIdsForUser.mockResolvedValue([FIRST, SECOND]);

    await expect(service.listFavoriteIds(USER, [FIRST, SECOND])).resolves.toEqual({ ids: [FIRST, SECOND] });
  });

  it("likes a ready visible asset, shared or owned", async () => {
    mediaMock.getVisibleAsset.mockResolvedValue({ id: FIRST, status: "ready" });

    await service.addFavorite(USER, FIRST);

    expect(mediaMock.getVisibleAsset).toHaveBeenCalledWith(USER, FIRST);
    expect(repositoryMock.add).toHaveBeenCalledWith(USER, FIRST);
  });

  it("refuses a missing, someone else's, or pending asset", async () => {
    mediaMock.getVisibleAsset.mockRejectedValue(Object.assign(new Error("Asset not found."), { status: 404 }));

    await expect(service.addFavorite(USER, FIRST)).rejects.toMatchObject({ status: 404 });
    expect(repositoryMock.add).not.toHaveBeenCalled();
  });

  it("rejects a malformed asset id before touching media", async () => {
    await expect(service.addFavorite(USER, "not-an-id")).rejects.toMatchObject({ status: 404 });
    expect(mediaMock.getVisibleAsset).not.toHaveBeenCalled();
  });

  it("removes a favorite without failing when it is already gone", async () => {
    await service.removeFavorite(USER, FIRST);

    expect(repositoryMock.remove).toHaveBeenCalledWith(USER, FIRST);
  });
});
