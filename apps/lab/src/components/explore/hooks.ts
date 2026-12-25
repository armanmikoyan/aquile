"use client";

import { useMemo, useState } from "react";
import type { MediaFilter, MediaItem } from "@/lib/media/types";
import { appendUniqueMedia, filterMedia } from "@/lib/media/utils";
import { EXPLORE_PAGE_SIZE, EXPLORE_SEARCH_FIELDS } from "./constants";

export function useExploreGallery(items: readonly MediaItem[] = []) {
  const defaultKind: MediaFilter = items.some((item) => item.kind === "video") || !items.length ? "video" : "image";
  const [kind, setKind] = useState<MediaFilter>(defaultKind);
  const [query, setQuery] = useState("");
  const [paging, setPaging] = useState({ filter: "", pages: 1 });

  const unique = useMemo(() => appendUniqueMedia([], items), [items]);
  const groups = useMemo(() => {
    const matches = filterMedia(unique, query, EXPLORE_SEARCH_FIELDS);
    return {
      video: matches.filter((item) => item.kind === "video"),
      image: matches.filter((item) => item.kind === "image"),
    };
  }, [unique, query]);
  const filtered = groups[kind];
  const counts = { video: groups.video.length, image: groups.image.length };

  const filter = `${kind}\u0000${query}`;
  const pages = paging.filter === filter ? paging.pages : 1;
  const visible = useMemo(() => filtered.slice(0, pages * EXPLORE_PAGE_SIZE), [filtered, pages]);
  const hasMore = visible.length < filtered.length;

  const loadMore = () => {
    setPaging({ filter, pages: pages + 1 });
  };

  return {
    defaultKind,
    kind,
    setKind,
    counts,
    query,
    setQuery,
    filtered,
    visible,
    pages,
    hasMore,
    loadMore,
  };
}
