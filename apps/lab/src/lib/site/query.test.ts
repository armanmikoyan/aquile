// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { publicAssets, SEED_ASSETS, SITE_ENTRIES, validateContent } from "@aquile/site-content";

const engineRequest = vi.hoisted(() => vi.fn());
vi.mock("@/lib/engine", () => ({ engineRequest }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  engineRequest.mockReset();
});

it("renders public wall posters and clips without calling the engine", async () => {
  vi.stubEnv("STATIC_ASSETS_HOST", "media.example.com");
  const { getSite } = await import("./query");
  const { entries, assets, urlsExpireAt } = await getSite("home");
  expect(Object.keys(entries)).toEqual(["home"]);
  expect(entries.home?.wallColumns.length).toBeGreaterThan(0);
  for (const tile of entries.home!.wallColumns.flat()) {
    for (const id of [tile.assetId, tile.wallAssetId, tile.posterAssetId]) {
      expect(assets[id!].url).toMatch(/^https:\/\/media\.example\.com\/site\//);
    }
  }
  expect(urlsExpireAt).toBeNull();
  expect(engineRequest).not.toHaveBeenCalled();
});

it("uses the same packaged catalog and direct URLs without a host override", async () => {
  vi.stubEnv("STATIC_ASSETS_HOST", "");
  const { getSite } = await import("./query");
  const { entries, assets } = await getSite("home", "explore", "footer");
  expect(entries).toEqual({ home: SITE_ENTRIES.home, explore: SITE_ENTRIES.explore, footer: SITE_ENTRIES.footer });
  for (const item of entries.explore!.items) {
    expect(assets[item.assetId].url).toMatch(/^https:\/\/[^/]+\/site\//);
  }
  expect(engineRequest).not.toHaveBeenCalled();
});

it("rejects broken references, duplicate IDs and non-host CDN settings", () => {
  expect(() => validateContent(SITE_ENTRIES, [])).toThrow("Unknown public asset");
  expect(() => validateContent({}, [...SEED_ASSETS, SEED_ASSETS[0]])).toThrow("Duplicate");
  expect(() => publicAssets("media.example.com/path")).toThrow("hostname");
});

it("publishes all twenty home stills in Explore with matching image metadata", () => {
  const ids = SITE_ENTRIES.home!.imageItems.map((item) => item.assetId);
  expect(new Set(ids).size).toBe(20);
  const publicMedia = publicAssets("media.example.com");
  for (const id of ids) {
    expect(SITE_ENTRIES.explore!.items.some((item) => item.assetId === id && item.kind === "image")).toBe(true);
    const asset = publicMedia[id];
    expect(asset.kind).toBe("image");
    const [w, h] = asset.aspectRatio!.split(":").map(Number);
    expect(asset.width! / asset.height!).toBeCloseTo(w / h, 2);
  }
});
