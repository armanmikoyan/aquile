"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { MediaItem } from "@/lib/media/types";
import { appendUniqueMedia } from "@/lib/media/utils";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { loadFavoritePage, loadMediaPage } from "./client";

type Source = "assets" | "favorites";

export function useMediaPages(source: Source, initial: MediaItem[], initialCursor: string | null) {
  const [more, setMore] = useState<MediaItem[]>([]);
  const [next, setNext] = useState<string | null>();
  const [loading, setLoading] = useState(false);
  const requested = useRef<string | null>(null);
  const cursor = next === undefined ? initialCursor : next;
  const items = useMemo(() => appendUniqueMedia(initial, more), [initial, more]);

  const add = useCallback((item: MediaItem) => {
    setMore((current) => appendUniqueMedia(current, [item]));
  }, []);

  const loadMore = useCallback(async () => {
    // An observer can fire twice before React commits the loading state.
    if (!cursor || requested.current === cursor) return;

    requested.current = cursor;
    setLoading(true);

    try {
      const page = source === "assets" ? await loadMediaPage({ cursor }) : await loadFavoritePage(cursor);

      if (page.ok) setMore((current) => appendUniqueMedia(current, page.items));
      setNext(page.ok && page.nextCursor !== cursor ? page.nextCursor : null);
    } catch {
      setNext(null);
    } finally {
      setLoading(false);
    }
  }, [cursor, source]);

  return { items, cursor, loading, loadMore, add };
}

/** Grids own one sentinel. Studio shares its sentinel between picker tabs. */
export function useMediaGrid(source: Source, initial: MediaItem[], initialCursor: string | null) {
  const { items, cursor, loading, loadMore } = useMediaPages(source, initial, initialCursor);
  const sentinelRef = useInfiniteScroll(loadMore, { enabled: Boolean(cursor) && !loading, rearmOn: cursor });

  return { items, cursor, loading, sentinelRef };
}
