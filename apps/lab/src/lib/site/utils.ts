import { videoReferences } from "./video-references";
import type { MediaItem } from "@/lib/media/types";
import type { GenerationMode, StudioTake } from "@/lib/catalog/types";
import type { SiteAsset, SiteAudioTakeSeed, SiteMediaSeed, SitePayload } from "./types";

/** Convert a canonical ratio like `"9:16"` into CSS `aspect-ratio` (`"9 / 16"`). */
export function cssAspectFor(asset: SiteAsset): string {
  if (asset.aspectRatio && asset.aspectRatio.includes(":")) {
    return asset.aspectRatio.replace(":", " / ");
  }

  if (asset.width && asset.height) return `${asset.width} / ${asset.height}`;

  return "16 / 9";
}

/** Numeric width / height ratio used by masonry column balancing. */
export function aspectRatioNumber(cssAspect: string): number {
  const parts = cssAspect.split(/[/:]/).map((part) => Number.parseFloat(part.trim()));

  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1]) && parts[1] > 0) {
    return parts[0] / parts[1];
  }

  return 1;
}

/** Canonical display badge for a CSS `aspect-ratio` string (`"9 / 16"` -> `"9:16"`). */
export function aspectLabel(cssAspect: string): string {
  return cssAspect.replace(/\s*\/\s*/, ":");
}

// Stable across Home, Explore and the server-side Recreate request.
const IMAGE_EDITORS = ["Nano Banana Pro", "Nano Banana 3", "FLUX 3 Image"] as const;

function suggestedEditor(id: string) {
  let hash = 0;
  for (const char of id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return IMAGE_EDITORS[hash % IMAGE_EDITORS.length]!;
}

function showcasePrompt(prompt: string) {
  const text = prompt.replace(/^(?:(?:Wide|Landscape|Vertical|Portrait) +\d+:\d+|Square(?: 1:1)?)[.,]? +/i, "");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function textVideoPrompt(prompt: string) {
  return prompt
    .replace("Use the supplied opening frame to establish the composition and light. ", "")
    .replace("Start at the opening frame beneath", "Start beneath")
    .replace("Continue from the opening frame just above", "Fly just above")
    .replace("the angle shown in the opening frame", "a low angle")
    .replace(
      "Take the streaks of refracted sunlight in the opening frame as the starting direction",
      "Race toward streaks of sunlight refracted through violet crystals",
    )
    .replace(/ (?:shown )?(?:of|in|from) the opening frame/, "");
}

export function videoExamplePrompt(prompt: string) {
  return prompt
    .replace("Use the supplied opening frame to establish the composition and light.", "Start from @Image 1.")
    .replace("Start at the opening frame", "Start from @Image 1")
    .replace("the opening frame", "@Image 1");
}

export function resolveMediaItem(seed: SiteMediaSeed, assets: Record<string, SiteAsset>): MediaItem | null {
  const main = assets[seed.assetId];
  if (!main) return null;

  const reference = seed.kind === "video" ? videoReferences.get(seed.assetId) : undefined;
  const prompt =
    seed.kind === "video" && seed.openingAssetId
      ? reference
        ? videoExamplePrompt(seed.prompt)
        : textVideoPrompt(seed.prompt)
      : seed.prompt;
  const wall = seed.wallAssetId ? assets[seed.wallAssetId] : undefined;
  const poster = seed.posterAssetId ? assets[seed.posterAssetId] : undefined;
  const still = poster ?? (seed.kind === "image" ? main : undefined);

  return {
    id: seed.id,
    assetId: main.id,
    title: seed.title,
    prompt: seed.kind === "image" ? showcasePrompt(seed.prompt) : prompt,
    kind: seed.kind,
    category: seed.category,
    src: main.url,
    referenceThumbnail: reference,
    largePreviewSrc: seed.tileAssetId ? assets[seed.tileAssetId]?.url : undefined,
    wallSrc: wall?.url,
    previewSrc: wall && cssAspectFor(wall) === cssAspectFor(main) ? wall.url : undefined,
    poster: still?.url,
    posterSize: still?.width && still.height ? { width: still.width, height: still.height } : undefined,
    aspect: cssAspectFor(main),
    sourceModel: seed.model,
    model: seed.kind === "image" ? suggestedEditor(main.id) : seed.model.trim() || "Seedance 2.6",
    cost: seed.cost,
    duration: seed.duration,
    durationMs: main.durationMs,
    createdAt: seed.createdAt,
  };
}

export function resolveMediaItems(
  seeds: readonly SiteMediaSeed[] | undefined,
  assets: Record<string, SiteAsset>,
): MediaItem[] {
  if (!seeds) return [];

  return seeds.map((seed) => resolveMediaItem(seed, assets)).filter((item): item is MediaItem => item !== null);
}

/** System presets use the underlying shared asset id so they can be selected as generation inputs. */
export function resolvePresetItems(
  seeds: readonly SiteMediaSeed[] | undefined,
  assets: Record<string, SiteAsset>,
): MediaItem[] {
  if (!seeds) return [];

  return seeds
    .map((seed): MediaItem | null => {
      const item = resolveMediaItem(seed, assets);
      const main = assets[seed.assetId];

      return item && main ? { ...item, id: main.id } : null;
    })
    .filter((item): item is MediaItem => item !== null);
}

export function resolveAudioTakes(
  seeds: readonly SiteAudioTakeSeed[] | undefined,
  assets: Record<string, SiteAsset>,
): StudioTake[] {
  if (!seeds) return [];

  return seeds
    .map((seed): StudioTake | null => {
      const poster = assets[seed.posterAssetId];
      if (!poster) return null;

      return {
        id: seed.id,
        kind: "audio",
        title: seed.title,
        poster: poster.url,
        duration: seed.duration,
        createdAt: seed.createdAt,
      };
    })
    .filter((item): item is StudioTake => item !== null);
}

export function studioTakes(mode: GenerationMode, site: SitePayload): StudioTake[] {
  const studio = site.entries.studio;

  if (mode === "audio") return resolveAudioTakes(studio?.audioTakes, site.assets);

  return resolveMediaItems(mode === "video" ? studio?.videoTakes : studio?.imageTakes, site.assets);
}

/** Distribute mixed-aspect items into equal-width columns by always picking the shortest column. */
export function balanceColumns<T>(items: readonly T[], columnCount: number, aspectOf: (item: T) => number): T[][] {
  const count = Math.max(1, columnCount);
  const columns: T[][] = Array.from({ length: count }, () => []);
  const heights = Array.from({ length: count }, () => 0);

  for (const item of items) {
    let shortest = 0;

    for (let index = 1; index < count; index++) {
      if (heights[index] < heights[shortest]) shortest = index;
    }

    columns[shortest].push(item);
    const ratio = aspectOf(item);
    heights[shortest] += ratio > 0 ? 1 / ratio : 1;
  }

  return columns;
}
