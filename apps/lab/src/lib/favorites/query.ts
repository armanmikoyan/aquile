import type { EngineAssetPage } from "@/lib/media/types";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineUser } from "@/lib/engine/data";
import { MEDIA_PAGE_SIZE } from "@/lib/media/query";

/** One page URL for the user's liked assets. */
export function favoritesPath(cursor: string | null = null): string {
  const params = new URLSearchParams({ limit: String(MEDIA_PAGE_SIZE) });

  if (cursor) params.set("cursor", cursor);

  return `${ENGINE_PATHS.favorites}?${params.toString()}`;
}

/** The signed-in user's liked assets; null when signed out or on failure. */
export async function getFavorites(cursor: string | null = null): Promise<EngineAssetPage | null> {
  return engineUser<EngineAssetPage>(favoritesPath(cursor));
}

/** Only request membership for the public items on this board. */
export async function getFavoriteIds(ids: string[]): Promise<string[]> {
  const pages = [];
  for (let i = 0; i < ids.length; i += 100) {
    pages.push(
      engineUser<{ ids: string[] }>(`${ENGINE_PATHS.favorites}?fields=id&ids=${ids.slice(i, i + 100).join(",")}`),
    );
  }
  return (await Promise.all(pages)).flatMap((page) => page?.ids ?? []);
}
