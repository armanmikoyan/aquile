// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { publicAssets, SEED_ASSETS, SITE_ENTRIES, validateContent } from "@aquile/site-content";

const engineCached = vi.hoisted(() => vi.fn());
vi.mock("@/lib/engine/data", () => ({ engineCached }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  engineCached.mockReset();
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
  expect(engineCached).not.toHaveBeenCalled();
});

it("keeps signed media at request time when no CDN is configured", async () => {
  vi.stubEnv("STATIC_ASSETS_HOST", "");
  const { getSite } = await import("./query");
  const payload = { entries: {}, assets: {}, urlsExpireAt: "2030-01-01" };
  engineCached.mockResolvedValue(payload);
  expect(await getSite("home")).toBe(payload);
  expect((await getSite("footer")).entries.footer).toEqual(SITE_ENTRIES.footer);
  expect(engineCached).toHaveBeenCalledTimes(1);
});

it("rejects broken references, duplicate IDs and non-host CDN settings", () => {
  expect(() => validateContent(SITE_ENTRIES, [])).toThrow("Unknown public asset");
  expect(() => validateContent({}, [...SEED_ASSETS, SEED_ASSETS[0]])).toThrow("Duplicate");
  expect(() => publicAssets("media.example.com/path")).toThrow("hostname");
});
