"use client";

import { VIDEO_GRID_CELLS, VIDEO_GRID_CLASS } from "../video-grid";
import { ImageRows } from "../image-rows";
import type { MediaItem } from "@/lib/media/types";
import { assetKey } from "@/lib/media/utils";
import { useFavoriteIds } from "@/components/favorites/use-favorite-ids";
import { ImagesIcon } from "@phosphor-icons/react/ssr";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "cn";

import { EmptyState } from "@/ui/empty-state";
import { MediaCard } from "@/components/media-card";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { INSTANT_TRANSITION, LAYOUT_SPRING } from "@/motion/constants";
import { ITEM_HIDDEN, ITEM_SHOWN } from "@/motion/presence-list/constants";
import {
  FEATURED_VIDEO_SLOTS,
  EXPLORE_BOARD_CLASS,
  EXPLORE_BOARD_SLOTS,
  EXPLORE_PAGE_SIZE,
  EXPLORE_RESULTS_COPY,
} from "./constants";
import { chunkPages } from "./utils";
import type { ExploreGalleryProps } from "./types";

export function ExploreResults({
  gallery: { filtered, visible, hasMore, loadMore, kind },
  favoriteIds = [],
}: ExploreGalleryProps) {
  const reduceMotion = useReducedMotion();
  const { liked, setFavorite } = useFavoriteIds(favoriteIds);
  const pages = kind === "image" ? [visible] : chunkPages(visible, EXPLORE_PAGE_SIZE);
  const sentinelRef = useInfiniteScroll(loadMore, { enabled: hasMore, rearmOn: `${kind}-${visible.length}` });

  const card = (item: MediaItem) => (
    <MediaCard
      showRecreate
      item={item}
      fill
      className="h-full max-lg:rounded-sm"
      favorite={liked.has(assetKey(item))}
      onFavoriteChange={(favorite) => setFavorite(assetKey(item), favorite)}
    />
  );

  return (
    <div className="flex flex-1 flex-col pt-1">
      <div className="sr-only" role="status">
        {kind === "image" ? "Image results" : "Video results"}
      </div>

      {filtered.length ? (
        // Cards swap in place: a filter change fades the leaving
        // frame out and the arriving one in. Nothing glides between slots, so
        // a cached board is never animated back into place when the route is
        // revealed again.
        <div
          className={cn(
            "flex flex-col gap-gallery max-sm:-mx-[calc(.75rem-var(--spacing-gallery))]",
            kind === "image" ? "sm:gap-2" : "lg:gap-3",
          )}
        >
          {pages.map((page, pageIndex) => {
            // A partial final page has no matching mosaic. Keep its clips at their own ratios.
            if (kind === "image" || page.length < EXPLORE_PAGE_SIZE) {
              return (
                <ImageRows
                  key={pageIndex}
                  cells={page.map((item) => ({ id: item.id, aspect: item.aspect, content: card(item) }))}
                />
              );
            }
            if (VIDEO_GRID_CELLS.every((_, index) => page[index]?.aspect === "16 / 9")) {
              return (
                <div key={pageIndex} className={VIDEO_GRID_CLASS}>
                  {page.map((item, index) => (
                    <div key={item.id} className={FEATURED_VIDEO_SLOTS[index]}>
                      {card(item)}
                    </div>
                  ))}
                </div>
              );
            }
            return (
              <div
                key={pageIndex}
                className={EXPLORE_BOARD_CLASS}
                style={{ aspectRatio: "12 / 12", gridTemplateRows: "repeat(12, minmax(0, 1fr))" }}
              >
                <AnimatePresence initial={false} mode="popLayout">
                  {page.map((item, slot) => (
                    <motion.div
                      key={slot}
                      exit={ITEM_HIDDEN}
                      transition={reduceMotion ? INSTANT_TRANSITION : LAYOUT_SPRING}
                      className={cn("relative", EXPLORE_BOARD_SLOTS[slot])}
                    >
                      <AnimatePresence initial={false} mode="popLayout">
                        <motion.div
                          key={item.id}
                          initial={reduceMotion ? false : ITEM_HIDDEN}
                          animate={ITEM_SHOWN}
                          exit={ITEM_HIDDEN}
                          transition={reduceMotion ? INSTANT_TRANSITION : LAYOUT_SPRING}
                          className="h-full"
                        >
                          {card(item)}
                        </motion.div>
                      </AnimatePresence>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState className="flex-1" icon={ImagesIcon} title={EXPLORE_RESULTS_COPY.emptyTitle} />
      )}

      {hasMore ? <div ref={sentinelRef} aria-hidden className="h-4 w-full" /> : null}
    </div>
  );
}
