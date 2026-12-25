"use client";

import { Skeleton } from "@/ui/skeleton";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/components/link";
import {
  ArrowUpRightIcon as ArrowUpRight,
  CloudArrowUpIcon as CloudArrowUp,
  XIcon as X,
} from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { SearchInput } from "@/ui/search-input";
import { useSessionUser } from "@/components/auth/hooks";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { cn } from "cn";

import { MediaPageRetry } from "@/components/assets/media-page-retry";
import { uploadAssetFile } from "@/components/assets/upload";
import { ASSETS_COPY } from "@/components/assets/constants";
import { filterAssets } from "@/components/assets/utils";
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
  const { user, loading: sessionLoading } = useSessionUser();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<MediaSourceFilter>("all");
  const [query, setQuery] = useState("");
  const [uploads, setUploads] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const page = source === "viral" ? null : source === "favorites" ? studio.favoritePage : studio.assetPage;
  const start = page?.start;
  useEffect(() => {
    void start?.();
  }, [start]);
  const hasMore = Boolean(page?.cursor);
  const loadingMore = page?.loading;
  const retry = page?.retry;
  const sentinelRef = useInfiniteScroll(() => void page?.loadMore(), {
    enabled: hasMore && !loadingMore && !retry,
    rearmOn: `${page?.cursor}:${source}:${query}`,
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
      studio.signIn();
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

  const emptyUploads = source === "uploaded" && !options.length && !hasMore && !loadingMore && !retry;
  const uploadTile = (
    <button
      type="button"
      onClick={() => fileInputRef.current?.click()}
      disabled={uploading}
      className={cn(
        "flex aspect-square shrink-0 flex-col items-center justify-center gap-1 rounded-lg bg-surface text-foreground transition-colors hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-foreground disabled:cursor-wait disabled:opacity-60",
        emptyUploads && "size-22",
      )}
    >
      <CloudArrowUp weight="bold" className="size-6 text-brand" />
      <span className="text-xs">{uploading ? STUDIO_COPY.controls.uploading : STUDIO_COPY.controls.upload}</span>
    </button>
  );

  return (
    <div role="region" aria-label={slotLabel(task, slot.role)} className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-start justify-between gap-3 px-4 pb-3 lg:pt-4">
        <div>
          <p className="text-sm font-medium">{slotLabel(task, slot.role)}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{slotSummary(task, slot)}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="hidden lg:grid size-11 lg:size-7 pointer-coarse:size-11 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
        >
          <X weight="regular" className="size-4" />
        </button>
      </div>

      <div className="px-4">
        <div className="flex flex-col gap-2">
          <SearchInput
            value={query}
            onValueChange={setQuery}
            placeholder={STUDIO_COPY.controls.search}
            ariaLabel={STUDIO_COPY.controls.search}
            className="w-full"
            inputClassName="bg-surface hover:bg-surface-hover"
          />
          <div role="group" aria-label={ASSETS_COPY.sourceFilterLabel} className="flex flex-wrap gap-1">
            {PICKER_SOURCE_FILTERS.map(({ value, label }) => (
              <Button
                type="button"
                key={value}
                variant="quiet"
                aria-pressed={source === value}
                onClick={() => setSource(value)}
                className="flex-auto px-2 text-label max-[24rem]:px-0.5! max-[24rem]:text-[12px]! aria-pressed:bg-brand/10 aria-pressed:text-brand"
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {uploadError ? (
        <p role="alert" className="px-4 pt-3 text-xs leading-relaxed text-danger">
          {uploadError}
        </p>
      ) : null}

      {emptyUploads ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <PickerMessage
            visual={uploadTile}
            title={needle ? STUDIO_COPY.controls.noMatches : STUDIO_COPY.controls.noUploadsByKind[slot.kind]}
            body={needle ? STUDIO_COPY.controls.noMatchesBody : STUDIO_COPY.controls.noUploadsBodyByKind[slot.kind]}
          >
            <Button asChild variant="quiet" size="sm">
              <Link href="/explore">
                <ArrowUpRight weight="bold" className="size-3.5" />
                {STUDIO_COPY.controls.explore}
              </Link>
            </Button>
          </PickerMessage>
        </div>
      ) : options.length > 0 || source === "uploaded" || loadingMore || retry || (hasMore && needle.length === 0) ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            key={source}
            className="grid min-h-0 flex-1 auto-rows-max grid-cols-3 content-start gap-2 overflow-y-auto p-4 sm:grid-cols-4"
          >
            {source === "uploaded" ? uploadTile : null}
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
            {loadingMore || (options.length === 0 && hasMore && !retry)
              ? Array.from({ length: 4 }, (_, index) => (
                  <Skeleton
                    key={`loading-${index}`}
                    aria-hidden="true"
                    data-picker-skeleton
                    className="aspect-square rounded-lg"
                  />
                ))
              : null}
            {hasMore && !retry ? <div ref={sentinelRef} className="col-span-full h-6" /> : null}
          </div>
          {retry ? <MediaPageRetry onRetry={retry} /> : null}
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

      <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-2 lg:pb-3">
        <span className="text-xs text-muted-foreground">
          {selectedIds.size} {STUDIO_COPY.controls.selected}
        </span>
        <Button size="sm" className="h-9 px-5 text-xs" onClick={onClose}>
          {STUDIO_COPY.controls.done}
        </Button>
      </div>
    </div>
  );
}
