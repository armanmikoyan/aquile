"use client";

import { SquaresFourIcon as LayoutGrid } from "@phosphor-icons/react/ssr";
import { useRouter, useSearchParams } from "next/navigation";
import { useSetAtom } from "jotai";
import { useCallback, useMemo, useRef, useState } from "react";
import { GenerateEmptyState } from "@/components/generate-empty-state";
import { appendUniqueMedia } from "@/components/media-card/utils";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { useRemovedAssetIds } from "@/components/media-viewer/removed";
import { attachmentAtom } from "@/components/studio/state";
import { loadMediaPage } from "@/lib/media/client";
import { Button } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { PageShell } from "@/ui/page-shell";
import { AssetsDropZone } from "./assets-drop-zone";
import { AssetsGrid } from "./assets-grid";
import { AssetsHeader } from "./assets-header";
import { AssetsToolbar } from "./assets-toolbar";
import { ASSETS_COPY } from "./constants";
import { countSources, filterAssets, groupAssetsByDay } from "./utils";
import type { MediaItem, MediaSourceFilter } from "@/components/media-card/types";

const LOADING_TILES = 6;

export function Assets({
  assets = [],
  trending = [],
  favoriteIds = [],
  initialCursor = null,
}: {
  assets?: MediaItem[];
  trending?: MediaItem[];
  favoriteIds?: string[];
  initialCursor?: string | null;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const picking = searchParams.has("pick");
  const kindsParam = searchParams.get("kinds");
  const setAttachment = useSetAtom(attachmentAtom);
  const removed = useRemovedAssetIds();
  const [source, setSource] = useState<MediaSourceFilter>("all");
  const [liked, setLiked] = useState(() => new Set(favoriteIds));
  const [uploads, setUploads] = useState<MediaItem[]>([]);
  const [more, setMore] = useState<MediaItem[]>([]);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const cursorRef = useRef(initialCursor);
  const loadingRef = useRef(false);

  const items = useMemo(
    () =>
      appendUniqueMedia(uploads, appendUniqueMedia(assets, more)).filter(
        (item) => !removed.has(item.assetId ?? item.id),
      ),
    [assets, more, removed, uploads],
  );

  const candidates = useMemo(() => {
    if (!kindsParam) return items;

    const allowed = new Set(kindsParam.split(","));

    return items.filter((item) => allowed.has(item.kind));
  }, [items, kindsParam]);

  const addUpload = useCallback((item: MediaItem) => {
    setUploads((current) => appendUniqueMedia(current, [item]));
  }, []);

  const pickAsset = useCallback(
    (asset: MediaItem) => {
      setAttachment({ name: asset.title, asset });
      router.push("/");
    },
    [router, setAttachment],
  );

  const setFavorite = useCallback((assetId: string, favorite: boolean) => {
    setLiked((current) => {
      if (current.has(assetId) === favorite) return current;

      const next = new Set(current);

      if (favorite) next.add(assetId);
      else next.delete(assetId);

      return next;
    });
  }, []);

  const loadMore = useCallback(async () => {
    const next = cursorRef.current;

    if (!next || loadingRef.current) return;

    loadingRef.current = true;
    setLoading(true);

    try {
      const result = await loadMediaPage({ cursor: next });

      if (!result.ok) {
        cursorRef.current = null;
        setCursor(null);
        return;
      }

      setMore((current) => appendUniqueMedia(current, result.items));
      cursorRef.current = result.nextCursor;
      setCursor(result.nextCursor);
    } catch {
      cursorRef.current = null;
      setCursor(null);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  const sentinelRef = useInfiniteScroll(loadMore, {
    enabled: Boolean(cursor) && !loading,
    rearmOn: items.length,
  });

  const visible = filterAssets(candidates, source);
  const groups = groupAssetsByDay(visible);
  const counts = countSources(candidates);
  const awaitingMore = Boolean(cursor) || loading;
  const empty = candidates.length === 0 && !awaitingMore;
  const filterEmpty = !empty && visible.length === 0 && !awaitingMore;
  const showSkeletons = loading || (visible.length === 0 && awaitingMore);

  return (
    <PageShell>
      <AssetsHeader picking={picking} />
      <AssetsDropZone onUploaded={addUpload} />
      <AssetsToolbar source={source} counts={counts} onSourceChange={setSource} />

      {empty ? <GenerateEmptyState kind="assets" trending={trending} className="mt-3" /> : null}

      {filterEmpty ? (
        <EmptyState
          icon={LayoutGrid}
          title={ASSETS_COPY.filteredEmptyTitle}
          description={ASSETS_COPY.filteredEmptyDescription}
          action={
            <Button variant="subtle" size="cta-xs" onClick={() => setSource("all")}>
              {ASSETS_COPY.showAll}
            </Button>
          }
          className="mt-3"
        />
      ) : null}

      {visible.length ? (
        <AssetsGrid
          groups={groups}
          favoriteIds={liked}
          onFavoriteChange={setFavorite}
          onSelect={picking ? pickAsset : undefined}
        />
      ) : null}

      {showSkeletons ? (
        <div
          aria-hidden="true"
          data-assets-loading
          className="mt-2 columns-2 gap-2.5 sm:columns-3 lg:columns-4 xl:columns-6"
        >
          {Array.from({ length: LOADING_TILES }, (_, index) => (
            <div
              key={index}
              className="skeleton-pulse mb-2.5 aspect-square break-inside-avoid rounded-lg border border-transparent bg-surface-raised"
            />
          ))}
        </div>
      ) : null}

      {cursor ? <div ref={sentinelRef} className="h-8" /> : null}
    </PageShell>
  );
}
