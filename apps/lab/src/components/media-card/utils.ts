import { cssAspectFor } from "@/components/site/utils";
import { MEDIA_CARD_COPY, MEDIA_DATE_LOCALE, UPLOAD_CATEGORY } from "./constants";
import type { EngineAsset, MediaFilter, MediaItem, MediaSearchField } from "./types";

/** A stable app URL that resolves to a fresh signed storage URL on every request. */
export function assetSource(assetId: string): string {
  return `/api/media/${encodeURIComponent(assetId)}`;
}

/** The same stable app URL, asking storage to send the file as an attachment. */
export function assetDownloadSource(assetId: string): string {
  return `${assetSource(assetId)}?download=1`;
}

export function shortDate(iso: string): string {
  return new Intl.DateTimeFormat(MEDIA_DATE_LOCALE, { month: "short", day: "numeric" }).format(new Date(iso));
}

/** An uploaded engine asset as a card; null until it has a signed URL. */
export function toMediaItem(asset: EngineAsset): MediaItem | null {
  if (!asset.url) return null;

  const generated = asset.origin === "generated";
  const generation = asset.generation ?? undefined;

  return {
    id: asset.id,
    assetId: asset.id,
    title: `${asset.kind.charAt(0).toUpperCase()}${asset.kind.slice(1)} ${generated ? MEDIA_CARD_COPY.generation : MEDIA_CARD_COPY.upload}`,
    prompt: generation ? (generation.prompt ?? "") : asset.contentType,
    kind: asset.kind,
    category: UPLOAD_CATEGORY,
    src: asset.url,
    poster: asset.kind === "image" ? asset.url : undefined,
    fallbackSrc: assetSource(asset.id),
    aspect: cssAspectFor({ ...asset, url: asset.url }),
    model:
      generation?.modelName ??
      generation?.modelId ??
      (generated ? MEDIA_CARD_COPY.generatedModel : MEDIA_CARD_COPY.uploadModel),
    cost: 0,
    createdAt: shortDate(asset.createdAt),
    uploadedAt: asset.createdAt,
    origin: asset.origin,
    generation,
  };
}

/** Append a newer page, keeping the first copy of each id and the current array when nothing is new. */
export function appendUniqueMedia(current: MediaItem[], next: readonly MediaItem[]): MediaItem[] {
  const seen = new Set(current.map((item) => item.id));
  const added = next.filter((item) => !seen.has(item.id));

  return added.length === 0 ? current : [...current, ...added];
}

export function mixMediaByKind(items: readonly MediaItem[]): MediaItem[] {
  const videos = items.filter((item) => item.kind === "video");
  const images = items.filter((item) => item.kind === "image");
  const mixed: MediaItem[] = [];

  for (let index = 0; index < Math.max(videos.length, images.length); index++) {
    if (videos[index]) mixed.push(videos[index]);
    if (images[index]) mixed.push(images[index]);
  }

  return mixed;
}

export function filterMedia(
  items: readonly MediaItem[],
  filter: MediaFilter,
  query = "",
  fields: readonly MediaSearchField[] = [],
): MediaItem[] {
  const normalized = query.trim().toLowerCase();

  return items.filter(
    (item) =>
      (filter === "all" || item.kind === filter) &&
      (!normalized || fields.some((field) => item[field].toLowerCase().includes(normalized))),
  );
}
