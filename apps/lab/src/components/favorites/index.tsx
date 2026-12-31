"use client";

import { CompassIcon as Compass } from "@phosphor-icons/react/ssr";
import { useMemo, useState } from "react";
import { PresenceList } from "@/motion/presence-list";
import { MediaPageRetry, MediaPageSentinel } from "@/components/assets/media-page-retry";
import { Link } from "@/components/link";
import { MediaCard } from "@/components/media-card";
import { appendUniqueMedia, assetKey } from "@/lib/media/utils";
import { MediaGridTiles } from "@/components/media-grid-skeleton";
import { useMediaGrid } from "@/lib/media/use-media-pages";
import type { MediaItem } from "@/lib/media/types";
import { MediaEmptyState } from "@/components/media-empty-state";
import { PageShell } from "@/ui/page-shell";
import { Button } from "@/ui/button";
import { FAVORITES_COPY } from "./constants";
import { FavoritesHeader } from "./favorites-header";
import { useFavoriteOverrides } from "./optimistic";
import { useRemovedAssetIds } from "@/components/media-viewer/removed";

export function Favorites({
  items = [],
  initialCursor = null,
}: {
  items?: MediaItem[];
  initialCursor?: string | null;
}) {
  const [exiting, setExiting] = useState(false);
  const { items: all, cursor, loading, retry, sentinelRef } = useMediaGrid("favorites", items, initialCursor);
  const overrides = useFavoriteOverrides();
  const removedAssets = useRemovedAssetIds();
  const optimistic = useMemo(() => {
    const known = new Set(items.map(assetKey));
    const extras: MediaItem[] = [];

    for (const [key, override] of overrides) {
      if (override.liked && override.item && !known.has(key)) extras.push(override.item);
    }

    return extras.toReversed();
  }, [items, overrides]);

  const visible = useMemo(
    () =>
      appendUniqueMedia(optimistic, all).filter((item) => {
        const key = assetKey(item);

        if (removedAssets.has(key)) return false;

        return overrides.get(key)?.liked ?? true;
      }),
    [optimistic, all, overrides, removedAssets],
  );
  const awaitingMore = Boolean(cursor) || loading;
  const empty = visible.length === 0 && !awaitingMore && !exiting;
  const showSkeleton = visible.length === 0 && awaitingMore && !retry;

  return (
    <PageShell className="flex flex-1 flex-col">
      <FavoritesHeader />

      {empty ? (
        <MediaEmptyState
          artwork="favorites"
          title={FAVORITES_COPY.emptyTitle}
          description={FAVORITES_COPY.emptyDescription}
          action={
            <Button asChild size="cta">
              <Link href="/explore">
                <Compass aria-hidden className="size-4" />
                {FAVORITES_COPY.browseExplore}
              </Link>
            </Button>
          }
          className="mt-2 sm:mt-6"
        />
      ) : (
        <>
          <div
            aria-busy={loading}
            className="relative mt-3 sm:mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4"
          >
            <PresenceList items={visible} itemClassName="relative" onExitComplete={() => setExiting(false)}>
              {(item) => <MediaCard item={item} favorite onFavoriteChange={(favorite) => setExiting(!favorite)} />}
            </PresenceList>
            {showSkeleton || loading ? <MediaGridTiles tiles={visible.length ? 4 : undefined} /> : null}
          </div>

          {retry ? (
            <MediaPageRetry onRetry={retry} />
          ) : cursor ? (
            <MediaPageSentinel loading={loading} sentinelRef={sentinelRef} />
          ) : null}
        </>
      )}
    </PageShell>
  );
}
