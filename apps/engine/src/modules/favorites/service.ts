import { type AssetView, media } from "@/modules/media";
import type { PageQuery } from "@/shared/types";
import { isUuid, notFound, toPage } from "@/shared/utils";
import { FAVORITE_ERRORS } from "./constants";
import * as repository from "./repository";
import type { Favorite, FavoriteIds, FavoritePage } from "./types";

function assertAssetId(assetId: string): void {
  if (!isUuid(assetId)) throw notFound(FAVORITE_ERRORS.notFound);
}

async function signedAssets(userId: string, favorites: Favorite[]): Promise<AssetView[]> {
  const ids = favorites.map((favorite) => favorite.assetId);
  const assets = await media.getVisibleAssets(userId, ids);
  const byId = new Map(assets.map((asset) => [asset.id, asset]));

  return ids.map((id) => byId.get(id)).filter((asset): asset is AssetView => Boolean(asset));
}

/** One page of the user's liked assets, newest first, with fresh signed URLs. */
export async function listFavorites(userId: string, query: PageQuery): Promise<FavoritePage> {
  const favorites = await repository.listForUser(userId, query.limit + 1, query.cursor);
  const page = toPage(
    favorites.map((favorite) => ({ ...favorite, id: favorite.assetId })),
    query.limit,
  );

  return { assets: await signedAssets(userId, page.items), nextCursor: page.nextCursor };
}

/** Membership for the current board. */
export async function listFavoriteIds(userId: string, ids: string[]): Promise<FavoriteIds> {
  return { ids: await repository.listIdsForUser(userId, ids) };
}

/** Like a ready asset the user can see, including their own uploads and generations. */
export async function addFavorite(userId: string, assetId: string): Promise<void> {
  assertAssetId(assetId);

  await media.getVisibleAsset(userId, assetId);
  await repository.add(userId, assetId);
}

export async function removeFavorite(userId: string, assetId: string): Promise<void> {
  assertAssetId(assetId);
  await repository.remove(userId, assetId);
}
