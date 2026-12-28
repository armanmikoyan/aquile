"use client";

import { ImageRows } from "../image-rows";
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
  EXPLORE_BOARD_CLASS,
  EXPLORE_BOARD_ROW_ENDS,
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
  const pages = chunkPages(visible, EXPLORE_PAGE_SIZE);
  const sentinelRef = useInfiniteScroll(loadMore, { enabled: hasMore, rearmOn: visible.length });

  return (
    <div className="flex flex-1 flex-col pt-1">
      <div className="sr-only" role="status">
        <p className="text-xs text-muted-foreground">
          {filtered.length} {filtered.length === 1 ? EXPLORE_RESULTS_COPY.frame : EXPLORE_RESULTS_COPY.frames}
          {` (${kind})`}
        </p>
      </div>

      {filtered.length ? (
        // Cards swap in place: a filter change fades the leaving
        // frame out and the arriving one in. Nothing glides between slots, so
        // a cached board is never animated back into place when the route is
        // revealed again.
        <div className="flex flex-col gap-gallery max-sm:-mx-[calc(.75rem-var(--spacing-gallery))] lg:gap-3">
          {pages.map((page, pageIndex) => {
            if (kind === "image") {
              return (
                <ImageRows
                  key={pageIndex}
                  cells={page.map((item) => ({
                    id: item.id,
                    aspect: item.aspect,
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
              );
            }
            // A full page spans 12 rows; a short one stops at its last frame,
            // so the footer follows the board with no empty rows between.
            const rows = Math.max(...page.map((_, slot) => EXPLORE_BOARD_ROW_ENDS[slot]));

            return (
              <div
                key={pageIndex}
                className={EXPLORE_BOARD_CLASS}
                style={{ aspectRatio: `12 / ${rows}`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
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
                          <MediaCard
                            showRecreate
                            item={item}
                            fill
                            className="h-full max-lg:rounded-sm"
                            favorite={liked.has(assetKey(item))}
                            onFavoriteChange={(favorite) => setFavorite(assetKey(item), favorite)}
                          />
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

      {filtered.length ? <div ref={sentinelRef} aria-hidden className="h-4 w-full" /> : null}
    </div>
  );
}
