import "server-only";
import { firstMediaPage } from "@/lib/media/actions";
import type { StudioLibrary } from "./types";

export async function loadStudioLibrary(): Promise<StudioLibrary> {
  const [assets, favorites] = await Promise.all([firstMediaPage("assets"), firstMediaPage("favorites")]);
  return {
    assets: assets.items,
    favorites: favorites.items,
    initialAssetsCursor: assets.nextCursor,
    initialFavoritesCursor: favorites.nextCursor,
  };
}
