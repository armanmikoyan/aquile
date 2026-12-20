// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { SiteAsset, SiteMediaSeed, SitePayload } from "@/lib/site/types";
import { isGenerationMode, studioTakes } from "./utils";

const VIDEO_ASSET: SiteAsset = {
  id: "video",
  kind: "video",
  url: "https://r2.test/clip.mp4",
  width: 1080,
  height: 1920,
  durationMs: 15_000,
  aspectRatio: "9:16",
};

const IMAGE_ASSET: SiteAsset = {
  id: "image",
  kind: "image",
  url: "https://r2.test/image.jpg",
  width: 1024,
  height: 1024,
  durationMs: null,
  aspectRatio: "1:1",
};

const VIDEO_SEED: SiteMediaSeed = {
  id: "take-video",
  title: "Night Run",
  prompt: "Neon street at night",
  kind: "video",
  category: "Fashion",
  model: "Motion 2",
  cost: 0.51,
  duration: "0:15",
  createdAt: "12 min ago",
  assetId: VIDEO_ASSET.id,
};

const IMAGE_SEED: SiteMediaSeed = { ...VIDEO_SEED, id: "take-image", kind: "image", assetId: IMAGE_ASSET.id };

const SITE: SitePayload = {
  entries: {
    studio: {
      videoTakes: [VIDEO_SEED],
      imageTakes: [IMAGE_SEED],
      audioTakes: [
        { id: "take-audio", title: "Rain", posterAssetId: IMAGE_ASSET.id, duration: "0:30", createdAt: "1 h ago" },
      ],
      referenceSamples: { subject: IMAGE_ASSET.id },
    },
  },
  assets: { [VIDEO_ASSET.id]: VIDEO_ASSET, [IMAGE_ASSET.id]: IMAGE_ASSET },
  urlsExpireAt: null,
};

const EMPTY_SITE: SitePayload = { entries: {}, assets: {}, urlsExpireAt: null };

describe("create page utils", () => {
  it("accepts only studio modes", () => {
    expect(isGenerationMode("video")).toBe(true);
    expect(isGenerationMode("image")).toBe(true);
    expect(isGenerationMode("audio")).toBe(true);
    expect(isGenerationMode("music")).toBe(false);
  });

  it("picks the takes that match the mode", () => {
    expect(studioTakes("video", SITE).map((take) => take.id)).toEqual(["take-video"]);
    expect(studioTakes("image", SITE).map((take) => take.id)).toEqual(["take-image"]);
    expect(studioTakes("audio", SITE)).toEqual([expect.objectContaining({ id: "take-audio", kind: "audio" })]);
    expect(studioTakes("video", EMPTY_SITE)).toEqual([]);
  });
});
