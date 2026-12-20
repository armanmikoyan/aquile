"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Link } from "@/components/link";
import {
  ArrowUpRightIcon as ArrowUpRight,
  CloudArrowUpIcon as CloudArrowUp,
  XIcon as X,
} from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { SearchInput } from "@/ui/search-input";
import { useLoginHref, useSessionUser } from "@/components/auth/hooks";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { cn } from "cn";
import { AssetsSourceFilter } from "@/components/assets/assets-source-filter";
import { uploadAssetFile } from "@/components/assets/upload";
import { ASSETS_COPY } from "@/components/assets/constants";
import { countSources, filterAssets } from "@/components/assets/utils";
import type { MediaSourceFilter } from "@/lib/media/types";
import { STUDIO_COPY } from "../constants";
import { slotLabel, slotSummary } from "../utils";
import type { MediaItem } from "@/lib/media/types";
import type { StudioScopedProps } from "../types";
import type { InputSlot } from "@/lib/catalog/types";
import { PickerMessage, PickerEmpty, PickerAssetButton } from "./asset-picker-items";

const UPLOAD_ACCEPT: Record<InputSlot["kind"], string> = {
  image: "image/png,image/jpeg,image/webp",
  video: "video/mp4,video/quicktime,video/webm",
  audio: "audio/mpeg,audio/wav,audio/mp4,audio/ogg,audio/flac",
};

const PICKER_SOURCE_FILTERS: { value: MediaSourceFilter; label: string }[] = [
  { value: "all", label: ASSETS_COPY.sources.all },
  { value: "favorites", label: ASSETS_COPY.sources.favorites },
  { value: "viral", label: ASSETS_COPY.sources.viral },
  { value: "generated", label: ASSETS_COPY.sources.generated },
  { value: "uploaded", label: ASSETS_COPY.sources.uploaded },
];

export function AssetPickerContent({
  studio,
  slot,
  onClose,
}: StudioScopedProps & { slot: InputSlot; onClose: () => void }) {
  const router = useRouter();
  const loginHref = useLoginHref();
  const { user, loading: sessionLoading } = useSessionUser();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<MediaSourceFilter>("all");
  const [query, setQuery] = useState("");
  const [uploads, setUploads] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const paged = source === "favorites" ? "favorites" : source === "viral" ? "viral" : "assets";
  const hasMore = paged === "favorites" ? studio.hasMoreFavorites : paged === "assets" ? studio.hasMoreAssets : false;
  const loadingMore =
    paged === "favorites" ? studio.loadingFavorites : paged === "assets" ? studio.loadingAssets : false;
  const loadMore = paged === "favorites" ? studio.loadMoreFavorites : studio.loadMoreAssets;
  const sentinelRef = useInfiniteScroll(loadMore, {
    enabled: hasMore && !loadingMore,
    rearmOn: `${studio.assets.length}:${studio.favorites.length}:${source}:${query}`,
  });
  const task = studio.task;
  if (!task) return null;

  const selectedIds = new Set(studio.inputs.filter((input) => input.role === slot.role).map((input) => input.assetId));
  const favoriteIds = new Set(studio.favorites.map((asset) => asset.id));
  const uploadedIds = new Set(uploads.map((asset) => asset.id));
  const seeded =
    uploads.length > 0 ? [...uploads, ...studio.assets.filter((asset) => !uploadedIds.has(asset.id))] : studio.assets;
  // A generation that just finished lives in this studio's renders before the
  // refreshed server lists catch up, so surface it in the picker right away.
  const outputs = studio.renders.flatMap((render) => (render.output ? [render.output] : []));
  const seededIds = new Set(seeded.map((asset) => asset.id));
  const allAssets = [...outputs.filter((asset) => !seededIds.has(asset.id)), ...seeded];
  const kindAssets = allAssets.filter((asset) => asset.kind === slot.kind);
  const kindFavorites = studio.favorites.filter((asset) => asset.kind === slot.kind);
  const kindPresets = studio.presets.filter((asset) => asset.kind === slot.kind);
  const assetIds = new Set(kindAssets.map((asset) => asset.id));
  const kindAll = [...kindPresets.filter((asset) => !assetIds.has(asset.id)), ...kindAssets];
  const matchingKind = source === "favorites" ? kindFavorites : source === "viral" ? kindPresets : kindAll;
  const counts = {
    ...countSources(kindAssets),
    all: kindAll.length,
    favorites: kindFavorites.length,
    viral: kindPresets.length,
  };
  const needle = query.trim().toLowerCase();
  const options = (source === "viral" ? matchingKind : filterAssets(matchingKind, source, favoriteIds)).filter(
    (asset) =>
      !needle ||
      asset.title.toLowerCase().includes(needle) ||
      asset.prompt.toLowerCase().includes(needle) ||
      asset.model.toLowerCase().includes(needle),
  );
  const full = selectedIds.size >= slot.max;
  const hasFilters = source !== "all" || needle.length > 0;

  async function upload(file: File | undefined) {
    if (!file) return;

    if (sessionLoading) return;

    if (!user) {
      router.push(loginHref);
      return;
    }

    setUploadError(null);

    if (!file.type.startsWith(`${slot.kind}/`)) {
      setUploadError(STUDIO_COPY.controls.uploadWrongTypeByKind[slot.kind]);
      return;
    }

    setUploading(true);
    const result = await uploadAssetFile(file);
    setUploading(false);

    if (!result.ok) {
      setUploadError(result.message || STUDIO_COPY.controls.uploadFailed);
      return;
    }

    studio.addAsset(result.item);
    setUploads((current) => [result.item, ...current]);
    setSource("uploaded");
    setQuery("");

    if (slot.max === 1) {
      studio.addInput(result.item.id, slot.role);
      onClose();
    }
  }

  return (
    <div role="region" aria-label={slotLabel(task, slot.role)} className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-start justify-between gap-3 bg-surface-inset px-4 py-3.5">
        <div>
          <p className="text-sm font-medium">{slotLabel(task, slot.role)}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{slotSummary(task, slot)}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
        >
          <X weight="bold" className="size-3.5" />
        </button>
      </div>

      <div className="bg-surface-inset px-4 py-3">
        <SearchInput
          value={query}
          onValueChange={setQuery}
          placeholder={STUDIO_COPY.controls.search}
          ariaLabel={STUDIO_COPY.controls.search}
        />
        <div className="mt-2.5">
          <AssetsSourceFilter
            source={source}
            counts={counts}
            onSourceChange={setSource}
            options={PICKER_SOURCE_FILTERS}
            showCounts={false}
            showLabel={false}
          />
        </div>
      </div>

      {uploadError ? (
        <p role="alert" className="px-4 pt-3 text-xs leading-relaxed text-destructive">
          {uploadError}
        </p>
      ) : null}

      {options.length > 0 || source === "uploaded" || (hasMore && needle.length === 0) ? (
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div
            className={cn(
              "grid min-h-0 auto-rows-max grid-cols-3 content-start gap-2 overflow-y-auto p-4 sm:grid-cols-4",
              source === "uploaded" && options.length === 0 ? "flex-none" : "flex-1",
            )}
          >
            {source === "uploaded" ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg bg-surface-inset text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-wait disabled:opacity-60"
              >
                <CloudArrowUp weight="bold" className="size-5" />
                <span className="text-xs">
                  {uploading ? STUDIO_COPY.controls.uploading : STUDIO_COPY.controls.upload}
                </span>
              </button>
            ) : null}
            {options.map((asset) => {
              const selected = selectedIds.has(asset.id);

              return (
                <PickerAssetButton
                  key={asset.id}
                  asset={asset}
                  selected={selected}
                  disabled={!selected && full}
                  onSelect={() => {
                    if (selected) {
                      studio.removeInput(asset.id);
                      return;
                    }

                    studio.addInput(asset.id, slot.role);
                    if (slot.max === 1) onClose();
                  }}
                />
              );
            })}
            {loadingMore || (options.length === 0 && hasMore)
              ? Array.from({ length: 4 }, (_, index) => (
                  <div
                    key={`loading-${index}`}
                    aria-hidden="true"
                    data-picker-skeleton
                    className="skeleton-pulse aspect-square rounded-lg bg-surface-raised"
                  />
                ))
              : null}
            {hasMore ? <div ref={sentinelRef} className="col-span-full h-6" /> : null}
          </div>
          {source === "uploaded" && options.length === 0 && !hasMore && !loadingMore ? (
            <div className="pointer-events-none absolute inset-0">
              <PickerMessage
                icon={CloudArrowUp}
                title={
                  needle.length > 0 ? STUDIO_COPY.controls.noMatches : STUDIO_COPY.controls.noUploadsByKind[slot.kind]
                }
                body={
                  needle.length > 0
                    ? STUDIO_COPY.controls.noMatchesBody
                    : STUDIO_COPY.controls.noUploadsBodyByKind[slot.kind]
                }
              >
                <Button asChild size="sm">
                  <Link href="/explore">
                    <ArrowUpRight weight="bold" className="size-3.5" />
                    {STUDIO_COPY.controls.explore}
                  </Link>
                </Button>
              </PickerMessage>
            </div>
          ) : null}
        </div>
      ) : (
        <PickerEmpty
          source={source}
          favoritesEmpty={kindFavorites.length === 0}
          viralEmpty={kindPresets.length === 0}
          searching={needle.length > 0}
          canShowAll={hasFilters && source !== "favorites"}
          onShowAll={() => {
            setSource("all");
            setQuery("");
          }}
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept={UPLOAD_ACCEPT[slot.kind]}
        className="hidden"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          void upload(file);
        }}
      />

      <div className="flex shrink-0 items-center justify-between gap-3 bg-surface-inset px-4 py-3">
        <span className="text-xs text-muted-foreground">
          {selectedIds.size} {STUDIO_COPY.controls.selected}
        </span>
        <Button size="sm" className="h-7 px-3 text-xs" onClick={onClose}>
          {STUDIO_COPY.controls.done}
        </Button>
      </div>
    </div>
  );
}
