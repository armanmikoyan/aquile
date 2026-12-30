"use client";

import { ImagesIcon } from "@phosphor-icons/react/ssr";
import { useFavoriteIds } from "@/components/favorites/use-favorite-ids";
import { ImageRows } from "@/components/image-rows";
import { MediaCard } from "@/components/media-card";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { assetKey } from "@/lib/media/utils";
import { EmptyState } from "@/ui/empty-state";
import { exploreAspect, EXPLORE_RESULTS_COPY } from "./constants";
import type { ExploreGalleryProps } from "./types";

export function ExploreResults({
  gallery: { filtered, visible, hasMore, loadMore, kind },
  favoriteIds = [],
}: ExploreGalleryProps) {
  const { liked, setFavorite } = useFavoriteIds(favoriteIds);
  const sentinelRef = useInfiniteScroll(loadMore, {
    enabled: hasMore,
    rootMargin: kind === "video" ? "800px" : undefined,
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
        <EmptyState className="flex-1" icon={ImagesIcon} title={EXPLORE_RESULTS_COPY.emptyTitle} />
      )}

      {hasMore ? <div ref={sentinelRef} aria-hidden className="h-4 w-full" /> : null}
    </div>
  );
}
