"use client";

import { useMemo, useState } from "react";
import type { MediaFilter, MediaItem } from "@/lib/media/types";
import { filterMedia, mixMediaByKind } from "@/lib/media/utils";
import { EXPLORE_PAGE_SIZE, EXPLORE_SEARCH_FIELDS } from "./constants";

export function useExploreGallery(items: readonly MediaItem[] = []) {
  const [kind, setKind] = useState<MediaFilter>("all");
  const [query, setQuery] = useState("");
  const [paging, setPaging] = useState({ filter: "", pages: 1 });

  const filtered = useMemo(
    () => mixMediaByKind(filterMedia(items, kind, query, EXPLORE_SEARCH_FIELDS)),
    [items, kind, query],
  );

  const matched = useMemo(() => filterMedia(items, "all", query, EXPLORE_SEARCH_FIELDS), [items, query]);

  const counts = useMemo(() => {
    return {
      all: matched.length,
      video: matched.filter((item) => item.kind === "video").length,
      image: matched.filter((item) => item.kind === "image").length,
      audio: matched.filter((item) => item.kind === "audio").length,
    };
  }, [matched]);

  const filter = `${kind}\u0000${query}`;
  const pages = paging.filter === filter ? paging.pages : 1;
  const visible = useMemo(() => filtered.slice(0, pages * EXPLORE_PAGE_SIZE), [filtered, pages]);
  const hasMore = visible.length < filtered.length;

  const loadMore = () => {
    setPaging({ filter, pages: pages + 1 });
  };

  return {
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
