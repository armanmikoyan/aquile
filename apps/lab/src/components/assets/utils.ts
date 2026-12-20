import { MEDIA_DATE_LOCALE } from "@/lib/media/constants";
import type { MediaItem, MediaSourceFilter } from "@/lib/media/types";
import { ASSETS_COPY } from "./constants";
import type { AssetGroup } from "./types";

const DAY_MS = 86_400_000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** The upload moment; seeded showcase items only carry display copy, so they fall back to it. */
export function assetDate(asset: MediaItem): Date | null {
  const date = new Date(asset.uploadedAt ?? asset.createdAt);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

/** `Today` and `Yesterday` stay relative; older days name the weekday and date, like a phone gallery. */
export function dayLabel(date: Date, now = new Date()): string {
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);

  if (days === 0) return ASSETS_COPY.today;
  if (days === 1) return ASSETS_COPY.yesterday;

  return new Intl.DateTimeFormat(MEDIA_DATE_LOCALE, {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

/** Split a newest-first list into calendar days, keeping each day's order. */
export function groupAssetsByDay(assets: readonly MediaItem[], now = new Date()): AssetGroup[] {
  const groups: AssetGroup[] = [];
  const byKey = new Map<string, AssetGroup>();

  for (const asset of assets) {
    const date = assetDate(asset);
    const key = date ? dayKey(date) : "undated";
    let group = byKey.get(key);

    if (!group) {
      group = { key, label: date ? dayLabel(date, now) : ASSETS_COPY.undated, items: [] };
      byKey.set(key, group);
      groups.push(group);
    }

    group.items.push(asset);
  }

  return groups;
}

/** The time under a tile; the day is already the section header. */
export function assetTime(asset: MediaItem): string {
  const date = assetDate(asset);

  if (!date) return asset.createdAt;

  return new Intl.DateTimeFormat(MEDIA_DATE_LOCALE, { hour: "numeric", minute: "2-digit" }).format(date);
}

export function filterAssets(
  assets: readonly MediaItem[],
  source: MediaSourceFilter,
  favoriteIds: ReadonlySet<string> = new Set(),
): MediaItem[] {
  if (source === "favorites") return assets.filter((asset) => favoriteIds.has(asset.id));

  return source === "all" ? [...assets] : assets.filter((asset) => asset.origin === source);
}

export function countSources(
  assets: readonly MediaItem[],
  favoriteIds: ReadonlySet<string> = new Set(),
): Record<MediaSourceFilter, number> {
  return {
    all: assets.length,
    favorites: assets.filter((asset) => favoriteIds.has(asset.id)).length,
    viral: 0,
    generated: assets.filter((asset) => asset.origin === "generated").length,
    uploaded: assets.filter((asset) => asset.origin === "uploaded").length,
  };
}
