import { useMemo } from "react";
import { useMediaPages } from "@/lib/media/use-media-pages";
import { useRemovedAssetIds } from "@/components/media-viewer/removed";
import type { MediaItem } from "@/lib/media/types";
const EMPTY_MEDIA: MediaItem[] = [];
export function useStudioMedia(
  owner: string | undefined,
  initialAssets: MediaItem[] | undefined,
  initialAssetsCursor: string | null,
  initialFavorites: MediaItem[] | undefined,
  initialFavoritesCursor: string | null,
) {
  const {
    items: library,
    add: addAsset,
    ...assetPage
  } = useMediaPages(
    "assets",
    initialAssets ?? EMPTY_MEDIA,
    initialAssetsCursor,
    initialAssets === undefined ? owner : undefined,
  );
  const { items: liked, ...favoritePage } = useMediaPages(
    "favorites",
    initialFavorites ?? EMPTY_MEDIA,
    initialFavoritesCursor,
    initialFavorites === undefined ? owner : undefined,
  );
  const removed = useRemovedAssetIds();
  const assets = useMemo(() => library.filter((item) => !removed.has(item.id)), [library, removed]);
  const favorites = useMemo(() => liked.filter((item) => !removed.has(item.id)), [liked, removed]);
  return { assets, favorites, assetPage, favoritePage, addAsset };
}
