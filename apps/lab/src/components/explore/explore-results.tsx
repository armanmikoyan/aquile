"use client";

import { ArrowUpRightIcon, FilmStripIcon, ImagesIcon } from "@phosphor-icons/react/ssr";
import { useFavoriteIds } from "@/components/favorites/use-favorite-ids";
import { ImageRows } from "@/components/image-rows";
import { MediaCard } from "@/components/media-card";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { assetKey } from "@/lib/media/utils";
import { Link } from "@/components/link";
import { MediaEmptyState } from "@/components/media-empty-state";
import { Button } from "@/ui/button";
import { exploreAspect, EXPLORE_RESULTS_COPY } from "./constants";
import type { ExploreGalleryProps } from "./types";

export function ExploreResults({
  gallery: { filtered, visible, hasMore, loadMore, kind, hasMedia, setKind },
  favoriteIds = [],
}: ExploreGalleryProps) {
  const artwork = hasMedia ? kind : "explore";
  const empty = EXPLORE_RESULTS_COPY[artwork];
  const BrowseIcon = kind === "video" ? ImagesIcon : FilmStripIcon;
  const { liked, setFavorite } = useFavoriteIds(favoriteIds);
  const proximityPx = kind === "video" ? 800 : 300;
  const sentinelRef = useInfiniteScroll(loadMore, {
    enabled: hasMore,
    rootMargin: `${proximityPx}px`,
    proximityPx,
    rearmOn: `${kind}-${visible.length}`,
  });

  return (
    <div className="flex flex-1 flex-col pt-1">
      <div className="sr-only" role="status">
        {kind === "image" ? "Image results" : "Video results"}
      </div>

      {filtered.length ? (
        <div className="max-sm:-mx-[calc(.75rem-var(--spacing-gallery))]">
          <ImageRows
            video={kind === "video"}
            cells={visible.map((item) => ({
              id: item.id,
              aspect: kind === "video" ? exploreAspect(item.aspect) : item.aspect,
              content: (
                <MediaCard
                  showRecreate
                  item={item}
                  fill
                  className="h-full max-lg:rounded-sm"
                  favorite={liked.has(assetKey(item))}
                  onFavoriteChange={(favorite) => setFavorite(assetKey(item), favorite)}
                />
              ),
            }))}
          />
        </div>
      ) : (
        <MediaEmptyState
          artwork={artwork}
          title={empty.title}
          description={empty.description}
          action={
            hasMedia ? (
              <Button size="cta" onClick={() => setKind(kind === "video" ? "image" : "video")}>
                <BrowseIcon aria-hidden className="size-4" />
                {empty.action}
              </Button>
            ) : (
              <Button asChild size="cta">
                <Link href="/create/video">
                  <ArrowUpRightIcon aria-hidden className="size-4" />
                  {empty.action}
                </Link>
              </Button>
            )
          }
        />
      )}

      {hasMore ? (
        <div ref={sentinelRef} className="flex justify-center py-4">
          <button type="button" className="rounded-lg bg-surface px-4 py-2 text-sm hover:text-brand" onClick={loadMore}>
            Load more ({visible.length} of {filtered.length})
          </button>
        </div>
      ) : null}
    </div>
  );
}
