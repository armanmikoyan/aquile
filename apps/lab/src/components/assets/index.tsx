"use client";

import { Skeleton } from "@/ui/skeleton";
import { SquaresFourIcon as LayoutGrid } from "@phosphor-icons/react/ssr";
import { useRouter, useSearchParams } from "next/navigation";
import { useSetAtom } from "jotai";
import { useCallback, useMemo, useState } from "react";
import { useFavoriteIds } from "@/components/favorites/use-favorite-ids";
import { GenerateEmptyState } from "@/components/generate-empty-state";
import { assetKey, appendUniqueMedia } from "@/lib/media/utils";
import { useMediaGrid } from "@/lib/media/use-media-pages";
import { useRemovedAssetIds } from "@/components/media-viewer/removed";
import { attachmentAtom } from "@/lib/generations/draft";
import { Button } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { PageShell } from "@/ui/page-shell";
import { AssetsDropZone } from "./assets-drop-zone";
import { AssetsGrid } from "./assets-grid";
import { AssetsHeader } from "./assets-header";
import { AssetsToolbar } from "./assets-toolbar";
import { MediaPageRetry } from "./media-page-retry";
import { ASSETS_COPY } from "./constants";
import { countSources, filterAssets, groupAssetsByDay } from "./utils";
import type { MediaItem, MediaSourceFilter } from "@/lib/media/types";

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

  const [uploads, setUploads] = useState<MediaItem[]>([]);
  const { items: library, cursor, loading, retry, sentinelRef } = useMediaGrid("assets", assets, initialCursor);

  const items = useMemo(
    () => appendUniqueMedia(uploads, library).filter((item) => !removed.has(assetKey(item))),
    [library, removed, uploads],
  );

  const { liked, setFavorite } = useFavoriteIds([
    ...favoriteIds,
    ...items.filter((item) => item.isFavorite).map((item) => item.assetId ?? item.id),
  ]);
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

  const visible = useMemo(() => filterAssets(candidates, source), [candidates, source]);
  const groups = useMemo(() => groupAssetsByDay(visible), [visible]);
  const counts = useMemo(() => countSources(candidates), [candidates]);
  const awaitingMore = Boolean(cursor) || loading;
  const empty = candidates.length === 0 && !awaitingMore;
  const filterEmpty = !empty && visible.length === 0 && !awaitingMore;
  const showSkeletons = loading || (visible.length === 0 && awaitingMore && !retry);

  return (
    <PageShell className="flex flex-1 flex-col">
      <AssetsHeader picking={picking} />
      <AssetsDropZone onUploaded={addUpload} />
      <AssetsToolbar source={source} counts={counts} onSourceChange={setSource} />

      {empty ? <GenerateEmptyState kind="assets" trending={trending} className="mt-3 flex flex-1 flex-col" /> : null}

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
          className="mt-3 flex-1"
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
            <Skeleton
              key={index}
              className="mb-2.5 aspect-square break-inside-avoid rounded-lg border border-transparent"
            />
          ))}
        </div>
      ) : null}

      {retry ? <MediaPageRetry onRetry={retry} /> : cursor ? <div ref={sentinelRef} className="h-8" /> : null}
    </PageShell>
  );
}
