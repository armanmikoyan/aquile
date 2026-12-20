"use client";

import { CompassIcon as Compass, HeartIcon as Heart } from "@phosphor-icons/react/ssr";
import { useCallback, useMemo, useRef, useState } from "react";
import { PresenceList } from "@/motion/presence-list";
import { Link } from "@/components/link";
import { MediaCard } from "@/components/media-card";
import { appendUniqueMedia } from "@/components/media-card/utils";
import { MediaGridSkeleton } from "@/components/media-grid-skeleton";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import type { MediaItem } from "@/components/media-card/types";
import { EmptyState } from "@/ui/empty-state";
import { PageShell } from "@/ui/page-shell";
import { Button } from "@/ui/button";
import { loadFavoritePage } from "@/lib/media/client";
import { FAVORITES_COPY } from "./constants";
import { FavoritesHeader } from "./favorites-header";
import { useFavoriteOverrides } from "./optimistic";
import { useRemovedAssetIds } from "@/components/media-viewer/removed";

const assetKey = (item: MediaItem) => item.assetId ?? item.id;

export function Favorites({
  items = [],
  initialCursor = null,
}: {
  items?: MediaItem[];
  initialCursor?: string | null;
}) {
  const [removed, setRemoved] = useState<ReadonlySet<string>>(() => new Set());
  const [exiting, setExiting] = useState(false);
  const [more, setMore] = useState<MediaItem[]>([]);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const cursorRef = useRef(initialCursor);
  const loadingRef = useRef(false);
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
  const all = useMemo(() => appendUniqueMedia(items, more), [items, more]);
  const optimistic = useMemo(() => {
    const known = new Set(all.map(assetKey));
    const extras: MediaItem[] = [];

    for (const [key, override] of overrides) {
      if (override.liked && override.item && !known.has(key)) extras.push(override.item);
    }

    return extras.toReversed();
  }, [all, overrides]);

  const loadMore = useCallback(async () => {
    const next = cursorRef.current;

    if (!next || loadingRef.current) return;

    loadingRef.current = true;
    setLoading(true);

    try {
      const result = await loadFavoritePage(next);

      if (!result.ok) {
        cursorRef.current = null;
        setCursor(null);
        return;
      }

      setMore((current) => appendUniqueMedia(current, result.items));
      cursorRef.current = result.nextCursor;
      setCursor(result.nextCursor);
    } catch {
      cursorRef.current = null;
      setCursor(null);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  const sentinelRef = useInfiniteScroll(loadMore, {
    enabled: Boolean(cursor) && !loading,
    rearmOn: all.length,
  });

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
  const showSkeleton = loading || (visible.length === 0 && Boolean(cursor));

  return (
    <PageShell>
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
          className="mt-6"
        />
      ) : (
        <>
          <div className="mt-5 columns-1 gap-3 sm:columns-2 lg:columns-3 xl:columns-4">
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
          {cursor ? <div ref={sentinelRef} className="h-8" /> : null}
        </>
      )}
    </PageShell>
  );
}
