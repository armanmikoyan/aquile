import { describe, expect, it } from "vitest";
import type { AssetView } from "@/modules/media";
import { collectAssetIds, indexSiteAssets, isSiteKey, parseKeysQuery } from "./utils";

const ASSET_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ASSET_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe("isSiteKey and parseKeysQuery", () => {
  it("accepts clean dotted/dashed keys and rejects unsafe ones", () => {
    expect(isSiteKey("nav")).toBe(true);
    expect(isSiteKey("home.mosaic")).toBe(true);
    expect(isSiteKey("mega-menu_video")).toBe(true);
    expect(isSiteKey("../etc")).toBe(false);
    expect(isSiteKey("UpperCase")).toBe(false);
    expect(isSiteKey("")).toBe(false);
  });

  it("parses omitted, comma-separated, and invalid keys query params", () => {
    expect(parseKeysQuery({})).toEqual({ ok: true, value: null });
    expect(parseKeysQuery({ keys: "nav, home.wall, nav" })).toEqual({ ok: true, value: ["nav", "home.wall"] });
    expect(parseKeysQuery({ keys: "" }).ok).toBe(false);
    expect(parseKeysQuery({ keys: "nav,BAD KEY" }).ok).toBe(false);
  });
});

describe("collectAssetIds", () => {
  it("recursively finds every unique UUID stored under assetId or *AssetId", () => {
    const payload = {
      nav: { menus: [{ previews: [{ assetId: ASSET_A }, { assetId: "not-a-uuid" }] }] },
      wall: [{ assetId: ASSET_B, posterAssetId: ASSET_A }],
    };

    expect(collectAssetIds(payload)).toEqual([ASSET_A, ASSET_B]);
  });
});

describe("indexSiteAssets", () => {
  it("indexes ready shared assets and tracks the earliest URL expiry", () => {
    const assets: AssetView[] = [
      {
        id: ASSET_A,
        kind: "video",
        origin: "generated",
        contentType: "video/mp4",
        sizeBytes: 1024,
        status: "ready",
        createdAt: "2026-12-01T00:00:00.000Z",
        url: "https://storage.test/a.mp4",
        urlExpiresAt: "2026-12-07T00:00:00.000Z",
        width: 1080,
        height: 1920,
        durationMs: 15000,
        aspectRatio: "9:16",
      },
      {
        id: ASSET_B,
        kind: "image",
        origin: "generated",
        contentType: "image/png",
        sizeBytes: 2048,
        status: "ready",
        createdAt: "2026-12-01T00:00:00.000Z",
        url: "https://storage.test/b.png",
        urlExpiresAt: "2026-12-06T00:00:00.000Z",
        width: 2480,
        height: 3312,
        durationMs: null,
        aspectRatio: "3:4",
      },
    ];

    const result = indexSiteAssets(assets);

    expect(result.urlsExpireAt).toBe("2026-12-06T00:00:00.000Z");
    expect(result.assets[ASSET_A]).toMatchObject({
      url: "https://storage.test/a.mp4",
      aspectRatio: "9:16",
    });
    expect(result.assets[ASSET_B]).toMatchObject({ aspectRatio: "3:4", width: 2480, height: 3312 });
  });
});
