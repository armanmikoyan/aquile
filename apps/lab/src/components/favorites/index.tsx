"use client";

import { CompassIcon as Compass, HeartIcon as Heart } from "@phosphor-icons/react/ssr";
import { useCallback, useMemo, useState } from "react";
import { PresenceList } from "@/motion/presence-list";
import { MediaPageRetry } from "@/components/assets/media-page-retry";
import { Link } from "@/components/link";
import { MediaCard } from "@/components/media-card";
import { assetKey } from "@/lib/media/utils";
import { MediaGridSkeleton } from "@/components/media-grid-skeleton";
import { useMediaGrid } from "@/lib/media/use-media-pages";
import type { MediaItem } from "@/lib/media/types";
import { EmptyState } from "@/ui/empty-state";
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
  const [removed, setRemoved] = useState<ReadonlySet<string>>(() => new Set());
  const [exiting, setExiting] = useState(false);
  const { items: all, cursor, loading, retry, sentinelRef } = useMediaGrid("favorites", items, initialCursor);
  const setFavorite = useCallback((assetId: string, favorite: boolean) => {
    if (!favorite) setExiting(true);

    setRemoved((current) => {
      const next = new Set(current);

      if (favorite) next.delete(assetId);
      else next.add(assetId);

      return next;
    });
  }, []);

  const overrides = useFavoriteOverrides();
  const removedAssets = useRemovedAssetIds();
  const optimistic = useMemo(() => {
    const known = new Set(all.map(assetKey));
    const extras: MediaItem[] = [];

    for (const [key, override] of overrides) {
      if (override.liked && override.item && !known.has(key)) extras.push(override.item);
    }

    return extras.toReversed();
  }, [all, overrides]);

  const visible = useMemo(
    () =>
      [...optimistic, ...all].filter((item) => {
        const key = assetKey(item);

        if (removed.has(key) || removedAssets.has(key)) return false;

        return overrides.get(key)?.liked ?? true;
      }),
    [optimistic, all, overrides, removed, removedAssets],
  );
  const awaitingMore = Boolean(cursor) || loading;
  const empty = visible.length === 0 && !awaitingMore && !exiting;
  const showSkeleton = loading || (visible.length === 0 && awaitingMore && !retry);

  return (
    <PageShell className="flex flex-1 flex-col">
      <FavoritesHeader />

      {empty ? (
        <EmptyState
          icon={Heart}
          title={FAVORITES_COPY.emptyTitle}
          description={FAVORITES_COPY.emptyDescription}
          action={
            <Button asChild size="cta-xs">
              <Link href="/explore">
                <Compass weight="bold" className="size-3.5" />
                {FAVORITES_COPY.browseExplore}
              </Link>
            </Button>
          }
          className="mt-2 flex-1 sm:mt-6"
        />
      ) : (
        <>
          <div className="mt-3 sm:mt-5 columns-2 gap-3 lg:columns-3 xl:columns-4">
            <PresenceList
              items={visible}
              itemClassName="relative mb-3 break-inside-avoid"
              onExitComplete={() => setExiting(false)}
            >
              {(item) => (
                <MediaCard
                  item={item}
                  aspect={item.aspect}
                  favorite
                  onFavoriteChange={(favorite) => setFavorite(assetKey(item), favorite)}
                />
              )}
            </PresenceList>
          </div>

          {showSkeleton ? <MediaGridSkeleton className="mt-3" tiles={4} /> : null}
          {retry ? <MediaPageRetry onRetry={retry} /> : cursor ? <div ref={sentinelRef} className="h-8" /> : null}
        </>
      )}
    </PageShell>
  );
}
