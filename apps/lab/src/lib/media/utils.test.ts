// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { EngineAsset } from "./types";
import { appendUniqueMedia, assetDownloadSource, assetSource, shortDate, toMediaItem } from "@/lib/media/utils";

const asset: EngineAsset = {
  id: "ast_1",
  kind: "video",
  origin: "uploaded",
  contentType: "video/mp4",
  width: 1920,
  height: 1080,
  durationMs: 5000,
  aspectRatio: null,
  createdAt: "2026-03-14T12:00:00.000Z",
  url: "https://media.test/ast_1.mp4",
};

describe("asset URLs", () => {
  it("keeps permanent public URLs on the same optimizer path as site tiles", () => {
    const item = toMediaItem({ ...asset, kind: "image", urlExpiresAt: null })!;
    expect(item.fallbackSrc).toBeUndefined();
    expect(appendUniqueMedia([], [item, item])).toEqual([item]);
  });
  it("builds stable view and download URLs", () => {
    expect(assetSource("ast_1")).toBe("/api/media/ast_1");
    expect(assetDownloadSource("ast_1")).toBe("/api/media/ast_1?download=1");
  });
});

describe("shortDate", () => {
  it("formats an ISO timestamp as month and day", () => {
    expect(shortDate("2026-03-14T12:00:00.000Z")).toBe("Mar 14");
  });
});

describe("toMediaItem", () => {
  it("maps an uploaded asset to a card", () => {
    expect(toMediaItem(asset)).toMatchObject({
      id: "ast_1",
      title: "Video upload",
      prompt: "video/mp4",
      kind: "video",
      src: "https://media.test/ast_1.mp4",
      fallbackSrc: "/api/media/ast_1",
      aspect: "1920 / 1080",
      model: "Upload",
      cost: 0,
      createdAt: "Mar 14",
    });
  });

  it("uses the signed URL and keeps a stable retry URL", () => {
    expect(toMediaItem({ ...asset, kind: "image" })).toMatchObject({
      src: "https://media.test/ast_1.mp4",
      poster: "https://media.test/ast_1.mp4",
      fallbackSrc: "/api/media/ast_1",
    });
  });

  it("maps an embedded generation immediately", () => {
    const generation = {
      id: "gen_1",
      prompt: "Use @Image 1 as the subject",
      modelId: "mdl_test",
      inputs: [{ assetId: "ast_ref", role: "reference_image", kind: "image" as const }],
    };

    expect(toMediaItem({ ...asset, generation })).toMatchObject({
      prompt: generation.prompt,
      model: "mdl_test",
      generation,
    });
  });

  it("skips an asset without a URL", () => {
    expect(toMediaItem({ ...asset, url: null })).toBeNull();
  });
});
