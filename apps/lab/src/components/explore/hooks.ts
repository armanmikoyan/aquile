"use client";

import { useMemo, useState } from "react";
import type { MediaFilter, MediaItem } from "@/lib/media/types";
import { appendUniqueMedia } from "@/lib/media/utils";
import { useExploreKind } from "./explore-kind";
import { EXPLORE_PAGE_SIZE } from "./constants";

export function useExploreGallery(items: readonly MediaItem[] = []) {
  const defaultKind: MediaFilter = items.some((item) => item.kind === "video") || !items.length ? "video" : "image";
  const [kind, setKind] = useExploreKind(defaultKind);
  const [paging, setPaging] = useState({ filter: "", pages: 1 });

  const unique = useMemo(() => appendUniqueMedia([], items), [items]);
  const groups = useMemo(() => {
    return {
      video: unique.filter((item) => item.kind === "video"),
      image: unique.filter((item) => item.kind === "image"),
    };
  }, [unique]);
  const filtered = groups[kind];

  const pages = paging.filter === kind ? paging.pages : 1;
  // Reserve the whole masonry layout. Native lazy loading fetches stills near the viewport.
  const visible = useMemo(
    () => (kind === "image" ? filtered : filtered.slice(0, pages * EXPLORE_PAGE_SIZE)),
    [filtered, kind, pages],
  );
  const hasMore = visible.length < filtered.length;

  const loadMore = () => {
    setPaging({ filter: kind, pages: pages + 1 });
  };

  return {
    kind,
    setKind,
    filtered,
    visible,
    pages,
    hasMore,
    loadMore,
  };
}
