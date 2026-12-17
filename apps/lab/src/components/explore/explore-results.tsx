"use client";

import { useState } from "react";
import { MagnifyingGlassIcon as Search } from "@phosphor-icons/react/ssr";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "cn";
import type { MediaItem } from "@/components/media-card/types";
import { Button } from "@/ui/button";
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

const favoriteIdOf = (item: MediaItem) => item.assetId ?? item.id;

export function ExploreResults({
  gallery: { filtered, visible, hasMore, loadMore, kind, setKind, setQuery },
  favoriteIds = [],
}: ExploreGalleryProps) {
  const reduceMotion = useReducedMotion();
  const [liked, setLiked] = useState(() => new Set(favoriteIds));
  const pages = chunkPages(visible, EXPLORE_PAGE_SIZE);
  const sentinelRef = useInfiniteScroll(loadMore, { enabled: hasMore, rearmOn: visible.length });

  const setFavorite = (item: MediaItem, favorite: boolean) => {
    const assetId = favoriteIdOf(item);

    setLiked((current) => {
      if (current.has(assetId) === favorite) return current;

      const next = new Set(current);

      if (favorite) next.add(assetId);
      else next.delete(assetId);

      return next;
    });
  };

  return (
    <div className="pt-6">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {filtered.length} {filtered.length === 1 ? EXPLORE_RESULTS_COPY.frame : EXPLORE_RESULTS_COPY.frames}
          {kind !== "all" ? ` (${kind})` : ""}
        </p>
      </div>

      {filtered.length ? (
        // Cards swap in place: a filter or search change fades the leaving
        // frame out and the arriving one in. Nothing glides between slots, so
        // a cached board is never animated back into place when the route is
        // revealed again.
        <div className="flex flex-col gap-3">
          {pages.map((page, pageIndex) => {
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
                            item={item}
                            fill
                            className="h-full"
                            favorite={liked.has(favoriteIdOf(item))}
                            onFavoriteChange={(favorite) => setFavorite(item, favorite)}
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
        <EmptyState
          icon={Search}
          title={EXPLORE_RESULTS_COPY.emptyTitle}
          description={EXPLORE_RESULTS_COPY.emptyDescription}
          action={
            <Button
              variant="outline"
              className="h-9 border-transparent lg:h-8"
              onClick={() => {
                setKind("all");
                setQuery("");
              }}
            >
              {EXPLORE_RESULTS_COPY.clearFilters}
            </Button>
          }
        />
      )}

      {filtered.length ? <div ref={sentinelRef} aria-hidden className="h-4 w-full" /> : null}
    </div>
  );
}
