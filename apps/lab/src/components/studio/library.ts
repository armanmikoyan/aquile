import "server-only";
import { engineUser } from "@/lib/engine/data";
import { getFavorites } from "@/lib/favorites/query";
import { MEDIA_PAGE_SIZE, mediaPath } from "@/lib/media/query";
import type { EngineAssetPage } from "@/components/media-card/types";
import { toMediaItem } from "@/components/media-card/utils";
import type { StudioLibrary } from "./types";

export async function loadStudioLibrary(): Promise<StudioLibrary> {
  const [assets, favorites] = await Promise.all([
    engineUser<EngineAssetPage>(mediaPath({ limit: MEDIA_PAGE_SIZE })),
    getFavorites(),
  ]);
  return {
    assets: (assets?.assets ?? []).map(toMediaItem).filter((item) => item !== null),
    favorites: (favorites?.assets ?? []).map(toMediaItem).filter((item) => item !== null),
    initialAssetsCursor: assets?.nextCursor ?? null,
    initialFavoritesCursor: favorites?.nextCursor ?? null,
  };
}
