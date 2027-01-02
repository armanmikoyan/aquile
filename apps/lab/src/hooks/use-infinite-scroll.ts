"use client";

import { useEffect, useRef } from "react";

type InfiniteScrollOptions = {
  /** Stop observing while there is nothing left to load. */
  enabled?: boolean;
  /** Start loading this far before the sentinel scrolls into view. */
  rootMargin?: string;
  /**
   * Change this whenever the list grows. An observer reports intersection
   * *changes* only, so a sentinel that stays in view after a page is appended
   * would never fire again; re-arming it makes it report its current state.
   */
  rearmOn?: unknown;
  /** Recheck distance on scroll and resize even if intersection events stall. */
  proximityPx?: number;
};

const DEFAULT_ROOT_MARGIN = "300px";

export function useInfiniteScroll(onLoadMore: () => void, options: InfiniteScrollOptions = {}) {
  const { enabled = true, rootMargin = DEFAULT_ROOT_MARGIN, rearmOn, proximityPx } = options;
  const sentinelRef = useRef<HTMLDivElement>(null);
  const handlerRef = useRef(onLoadMore);

  useEffect(() => {
    handlerRef.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    const sentinel = sentinelRef.current;

    if (!enabled || !sentinel) return;

    let frame = 0;
    let requested = false;
    function requestPage() {
      // Multiple signals can arrive before the next batch commits.
      if (requested && proximityPx !== undefined) return;
      requested = true;
      handlerRef.current();
    }

    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            (entries) => {
              if (entries.some((entry) => entry.isIntersecting)) requestPage();
            },
            { rootMargin },
          );
    observer?.observe(sentinel);

    const checkDistance = () => {
      if (frame || requested || proximityPx === undefined) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const { top, bottom, height } = sentinel.getBoundingClientRect();
        if (height > 0 && top <= window.innerHeight + proximityPx && bottom >= 0) requestPage();
      });
    };
    if (proximityPx !== undefined) {
      // Capture scroll from nested workspace containers as well as the viewport.
      window.addEventListener("scroll", checkDistance, { capture: true, passive: true });
      window.addEventListener("resize", checkDistance);
      checkDistance();
    }
    return () => {
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", checkDistance, true);
      window.removeEventListener("resize", checkDistance);
    };
  }, [enabled, rootMargin, rearmOn, proximityPx]);

  return sentinelRef;
}
