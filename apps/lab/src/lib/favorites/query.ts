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

/** Every liked asset id, so Explore and Assets can paint hearts on first render. */
export async function getFavoriteIds(): Promise<string[]> {
  const data = await engineUser<{ ids: string[] }>(`${ENGINE_PATHS.favorites}/ids`);

  return data?.ids ?? [];
}
