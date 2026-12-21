import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AssetView } from "@/modules/media";

const repositoryMock = vi.hoisted(() => ({
  findAll: vi.fn(),
  findByKeys: vi.fn(),
  findByKey: vi.fn(),
}));

const mediaMock = vi.hoisted(() => ({
  getSharedAssets: vi.fn(),
  sharedUrlTtlSeconds: 518_400,
}));

vi.mock("./repository", () => repositoryMock);
vi.mock("@/modules/media", () => ({ media: mediaMock }));

import * as service from "./service";

const ASSET_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const sharedAsset: AssetView = {
  id: ASSET_ID,
  kind: "video",
  origin: "generated",
  contentType: "video/mp4",
  sizeBytes: 1024,
  status: "ready",
  createdAt: "2026-12-01T00:00:00.000Z",
  url: "https://storage.test/clip.mp4",
  urlExpiresAt: "2026-12-07T00:00:00.000Z",
  width: 1080,
  height: 1920,
  durationMs: 15000,
  aspectRatio: "9:16",
};

describe("site service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mediaMock.getSharedAssets.mockResolvedValue([sharedAsset]);
  });

  describe("getEntries", () => {
    it("returns requested entries (null when unseeded) and hydrates all assetIds in one batch", async () => {
      repositoryMock.findByKeys.mockResolvedValue([
        {
          key: "nav",
          data: { links: [{ label: "Pricing", href: "/pricing" }] },
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
        { key: "home.wall", data: { items: [{ assetId: ASSET_ID }] }, updatedAt: "2026-12-01T00:00:00.000Z" },
      ]);

      const result = await service.getEntries(["nav", "home.wall", "footer"]);

      expect(repositoryMock.findByKeys).toHaveBeenCalledWith(["nav", "home.wall", "footer"]);
      expect(mediaMock.getSharedAssets).toHaveBeenCalledWith([ASSET_ID], 518_400);
      expect(result.entries).toEqual({
        nav: { links: [{ label: "Pricing", href: "/pricing" }] },
        "home.wall": { items: [{ assetId: ASSET_ID }] },
        footer: null,
      });
      expect(result.assets[ASSET_ID]).toMatchObject({ url: sharedAsset.url, aspectRatio: "9:16" });
      expect(result.urlsExpireAt).toBe(sharedAsset.urlExpiresAt);
    });

    it("loads every entry when no keys filter is passed and skips media when no assets exist", async () => {
      repositoryMock.findAll.mockResolvedValue([
        { key: "footer", data: { sections: [] }, updatedAt: "2026-12-01T00:00:00.000Z" },
      ]);

      const result = await service.getEntries(null);

      expect(repositoryMock.findAll).toHaveBeenCalled();
      expect(mediaMock.getSharedAssets).not.toHaveBeenCalled();
      expect(result).toEqual({ entries: { footer: { sections: [] } }, assets: {}, urlsExpireAt: null });
    });
  });

  describe("getEntry", () => {
    it("returns one entry with hydrated assets", async () => {
      repositoryMock.findByKey.mockResolvedValue({
        key: "login.hero",
        data: { assetId: ASSET_ID, title: "Orange Room" },
        updatedAt: "2026-12-01T00:00:00.000Z",
      });

      const result = await service.getEntry("login.hero");

      expect(result).toMatchObject({
        key: "login.hero",
        data: { assetId: ASSET_ID, title: "Orange Room" },
        urlsExpireAt: sharedAsset.urlExpiresAt,
      });
      expect(result.assets[ASSET_ID]).toMatchObject({ url: sharedAsset.url });
    });

    it("returns 404 for an invalid or missing key without querying on invalid keys", async () => {
      repositoryMock.findByKey.mockResolvedValue(null);

      await expect(service.getEntry("missing")).rejects.toMatchObject({ status: 404 });
      await expect(service.getEntry("BAD KEY")).rejects.toMatchObject({ status: 404 });
      expect(repositoryMock.findByKey).toHaveBeenCalledTimes(1);
    });
  });
});
