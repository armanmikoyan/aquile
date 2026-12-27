// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { publicAssets, SEED_ASSETS, SITE_ENTRIES, validateContent } from "@aquile/site-content";

const cacheLife = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ cacheLife, io: async () => undefined }));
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

it("keeps signed media at request time when no CDN is configured", async () => {
  vi.stubEnv("STATIC_ASSETS_HOST", "");
  const { getSite } = await import("./query");
  const payload = { entries: {}, assets: {}, urlsExpireAt: "2030-01-01" };
  engineRequest.mockResolvedValue({ ok: true, data: payload });
  expect(await getSite("home")).toBe(payload);
  expect((await getSite("footer")).entries.footer).toEqual(SITE_ENTRIES.footer);
  expect(engineRequest).toHaveBeenCalledTimes(1);
});

it("rejects broken references, duplicate IDs and non-host CDN settings", () => {
  expect(() => validateContent(SITE_ENTRIES, [])).toThrow("Unknown public asset");
  expect(() => validateContent({}, [...SEED_ASSETS, SEED_ASSETS[0]])).toThrow("Duplicate");
  expect(() => publicAssets("media.example.com/path")).toThrow("hostname");
});

it("distinguishes permanent media, signed URLs and failed reads", async () => {
  vi.stubEnv("STATIC_ASSETS_HOST", "");
  const { getSite } = await import("./query");
  engineRequest
    .mockResolvedValueOnce({ ok: true, data: { urlsExpireAt: null } })
    .mockResolvedValueOnce({ ok: true, data: { urlsExpireAt: "2030-01-01" } })
    .mockResolvedValueOnce({ ok: false });
  await getSite("home");
  expect(cacheLife).toHaveBeenLastCalledWith({ stale: 3600, revalidate: 86400, expire: 604800 });
  await getSite("home");
  expect(cacheLife).toHaveBeenLastCalledWith("hours");
  await getSite("home");
  expect(cacheLife).toHaveBeenLastCalledWith("seconds");
});

it("publishes the ten home stills in Explore with matching image metadata", () => {
  const ids = SITE_ENTRIES.home!.imageItems.slice(0, 10).map((item) => item.assetId);
  expect(new Set(ids).size).toBe(10);
  const publicMedia = publicAssets("media.example.com");
  for (const id of ids) {
    expect(SITE_ENTRIES.explore!.items.some((item) => item.assetId === id && item.kind === "image")).toBe(true);
    const asset = publicMedia[id];
    expect(asset.kind).toBe("image");
    const [w, h] = asset.aspectRatio!.split(":").map(Number);
    expect(asset.width! / asset.height!).toBeCloseTo(w / h, 2);
  }
});
