"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { MediaItem } from "@/lib/media/types";
import { appendUniqueMedia } from "@/lib/media/utils";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { loadFavoritePage, loadMediaPage } from "./client";

type Source = "assets" | "favorites";

export function useMediaPages(source: Source, initial: MediaItem[], initialCursor: string | null, lazyOwner?: string) {
  const [more, setMore] = useState<MediaItem[]>([]);
  const [next, setNext] = useState<string | null>();
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");
  const requested = useRef<string | null | undefined>(undefined);
  const completed = useRef(new Set<string>());
  const first = !!lazyOwner && initialCursor === null && next === undefined;
  const cursor = next === undefined ? initialCursor : next;
  const items = useMemo(() => appendUniqueMedia(appendUniqueMedia([], initial), more), [initial, more]);

  const add = useCallback((item: MediaItem) => {
    setMore((current) => appendUniqueMedia(current, [item]));
  }, []);

  const loadMore = useCallback(async () => {
    // An observer can fire twice before React commits the loading state.
    if ((!first && !cursor) || requested.current === cursor) return;

    requested.current = cursor;
    setStatus("loading");

    try {
      const page = source === "assets" ? await loadMediaPage({ cursor }) : await loadFavoritePage(cursor);

      if (!page.ok || (lazyOwner && page.ownerId !== lazyOwner)) {
        setStatus("failed");
        return;
      }

      setMore((current) => appendUniqueMedia(current, page.items));
      if (cursor) completed.current.add(cursor);
      setNext(page.nextCursor && !completed.current.has(page.nextCursor) ? page.nextCursor : null);
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  }, [cursor, source, first, lazyOwner]);

  // A failed cursor stays locked to observers until the user explicitly retries.
  function retry() {
    requested.current = undefined;
    return loadMore();
  }

  return {
    items,
    cursor,
    start: first ? loadMore : null,
    loading: status === "loading",
    loadMore,
    retry: status === "failed" ? retry : null,
    add,
  };
}

/** Grids own one sentinel. Studio shares its sentinel between picker tabs. */
export function useMediaGrid(source: Source, initial: MediaItem[], initialCursor: string | null) {
  const { items, cursor, loading, loadMore, retry } = useMediaPages(source, initial, initialCursor);
  const sentinelRef = useInfiniteScroll(loadMore, { enabled: Boolean(cursor) && !loading && !retry, rearmOn: cursor });

  return { items, cursor, loading, retry, sentinelRef };
}
