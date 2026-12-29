// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { MediaCategory } from "@/lib/media/types";
import type { SiteAsset, SiteMediaSeed } from "./types";
import {
  aspectLabel,
  aspectRatioNumber,
  balanceColumns,
  cssAspectFor,
  resolveAudioTakes,
  resolveMediaItems,
  resolvePresetItems,
} from "./utils";

const VIDEO_ASSET: SiteAsset = {
  id: "a1",
  kind: "video",
  url: "https://r2.test/clip.mp4",
  width: 1080,
  height: 1920,
  durationMs: 15_000,
  aspectRatio: "9:16",
};

const WALL_ASSET: SiteAsset = {
  id: "a3",
  kind: "video",
  url: "https://r2.test/clip-wall.mp4",
  width: 720,
  height: 1280,
  durationMs: 15_000,
  aspectRatio: "9:16",
};

const POSTER_ASSET: SiteAsset = {
  id: "a2",
  kind: "image",
  url: "https://r2.test/poster.jpg",
  width: 1080,
  height: 1920,
  durationMs: null,
  aspectRatio: "9:16",
};

describe("site utils", () => {
  it("formats aspect ratios with canonical, dimensional, and default fallbacks", () => {
    expect(cssAspectFor(VIDEO_ASSET)).toBe("9 / 16");
    expect(cssAspectFor({ ...VIDEO_ASSET, aspectRatio: null })).toBe("1080 / 1920");
    expect(cssAspectFor({ ...VIDEO_ASSET, aspectRatio: null, width: null, height: null })).toBe("16 / 9");
    expect(aspectLabel("9 / 16")).toBe("9:16");
    expect(aspectRatioNumber("16 / 9")).toBeCloseTo(16 / 9, 4);
    expect(aspectRatioNumber("invalid")).toBe(1);
    expect(aspectRatioNumber("16 / 0")).toBe(1);
  });

  it("resolves media seeds using hydrated asset URLs and skips missing assets", () => {
    const seed: SiteMediaSeed = {
      id: "extra-time",
      title: "Extra Time",
      prompt: "Stadium night match",
      kind: "video",
      category: "Fashion",
      model: "Motion 2",
      cost: 0.51,
      duration: "0:15",
      createdAt: "12 min ago",
      assetId: VIDEO_ASSET.id,
      wallAssetId: WALL_ASSET.id,
      posterAssetId: POSTER_ASSET.id,
    };

    const imageSeed: SiteMediaSeed = {
      ...seed,
      id: "image",
      prompt: "Wide 16:9 cinematic portrait",
      kind: "image",
      category: "Other" as MediaCategory,
      assetId: POSTER_ASSET.id,
      wallAssetId: undefined,
      posterAssetId: undefined,
    };

    const missingSeed: SiteMediaSeed = { ...seed, id: "missing", assetId: "missing" };

    expect(resolveMediaItems(undefined, {})).toEqual([]);

    const items = resolveMediaItems([seed, imageSeed, missingSeed], {
      a1: VIDEO_ASSET,
      a2: POSTER_ASSET,
      a3: WALL_ASSET,
    });

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      src: VIDEO_ASSET.url,
      wallSrc: WALL_ASSET.url,
      previewSrc: WALL_ASSET.url,
      poster: POSTER_ASSET.url,
      aspect: "9 / 16",
    });
    const [cropped] = resolveMediaItems([seed], { a1: VIDEO_ASSET, a3: { ...WALL_ASSET, aspectRatio: "4:5" } });
    expect(cropped.wallSrc).toBe(WALL_ASSET.url);
    expect(cropped.previewSrc).toBeUndefined();
    expect(items[1]).toMatchObject({
      prompt: "Cinematic portrait",
      src: POSTER_ASSET.url,
      wallSrc: undefined,
      poster: POSTER_ASSET.url,
    });
  });

  it("uses the shared asset id for system presets", () => {
    const seed: SiteMediaSeed = {
      id: "extra-time",
      title: "Extra Time",
      prompt: "Stadium night match",
      kind: "video",
      category: "Fashion",
      model: "Motion 2",
      cost: 0.51,
      duration: "0:15",
      createdAt: "12 min ago",
      assetId: VIDEO_ASSET.id,
    };

    expect(resolvePresetItems(undefined, {})).toEqual([]);
    expect(resolvePresetItems([seed, { ...seed, id: "missing", assetId: "missing" }], { a1: VIDEO_ASSET })).toEqual([
      expect.objectContaining({ id: VIDEO_ASSET.id, title: "Extra Time", src: VIDEO_ASSET.url }),
    ]);
  });

  it("resolves audio takes with hydrated poster URLs and drops unresolved entries", () => {
    expect(resolveAudioTakes(undefined, {})).toEqual([]);

    const takes = resolveAudioTakes(
      [
        { id: "audio-1", title: "Score", posterAssetId: "a2", duration: "0:30", createdAt: "5 min ago" },
        { id: "audio-2", title: "Missing", posterAssetId: "missing", duration: "0:15", createdAt: "2 min ago" },
      ],
      { a2: POSTER_ASSET },
    );

    expect(takes).toEqual([
      {
        id: "audio-1",
        kind: "audio",
        title: "Score",
        poster: POSTER_ASSET.url,
        duration: "0:30",
        createdAt: "5 min ago",
      },
    ]);
  });

  it("balances mixed-ratio items across equal-width columns by shortest height", () => {
    const items = [
      { id: "tall", ratio: 9 / 16 },
      { id: "wide-1", ratio: 16 / 9 },
      { id: "wide-2", ratio: 16 / 9 },
      { id: "wide-3", ratio: 0 },
    ];

    const columns = balanceColumns(items, 2, (item) => item.ratio);

    expect(columns[0].map((item) => item.id)).toEqual(["tall"]);
    expect(columns[1].map((item) => item.id)).toEqual(["wide-1", "wide-2", "wide-3"]);
  });
});
