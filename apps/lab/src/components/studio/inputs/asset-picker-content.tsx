"use client";

import { MEDIA_PAGE_SIZE } from "@/lib/media/query";
import { useEffect, useRef, useState } from "react";
import { CloudArrowUpIcon as CloudArrowUp, XIcon as X } from "@phosphor-icons/react/ssr";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { Button } from "@/ui/button";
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
import { ExploreAssetsLink, PickerMessage, PickerEmpty, PickerAssetButton } from "./asset-picker-items";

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

type PickerLibrary = StudioScopedProps<
  "assets" | "favorites" | "assetPage" | "favoritePage" | "addAsset" | "presets" | "signIn"
>["studio"];
type PickerProps = {
  studio: PickerLibrary;
  label: string;
  summary?: string;
  kinds: readonly MediaItem["kind"][];
  autoSelectUpload?: boolean;
  max: number;
  excludeId?: string;
  selectedIds?: ReadonlySet<string>;
  outputs?: MediaItem[];
  wrongType: string;
  onPick: (item: MediaItem, name?: string) => void;
  onRemove?: (id: string) => void;
  onClose: () => void;
};

export function AssetPickerContent({
  studio,
  slot,
  onClose,
}: StudioScopedProps & { slot: InputSlot; onClose: () => void }) {
  if (!studio.task) return null;
  return (
    <AssetPickerBody
      studio={studio}
      autoSelectUpload={studio.task === "character_swap"}
      excludeId={
        studio.sceneId ??
        (studio.task === "text_to_video" ? studio.inputs.find((input) => input.role !== slot.role)?.assetId : undefined)
      }
      label={studio.sceneId ? "Your character" : slotLabel(studio.task, slot.role)}
      summary={studio.sceneId ? "Choose one character image." : slotSummary(studio.task, slot)}
      kinds={[slot.kind]}
      max={studio.sceneId ? 1 : slot.max}
      selectedIds={
        new Set(
          studio.inputs
            .filter((input) => input.role === slot.role && input.assetId !== studio.sceneId)
            .map((input) => input.assetId),
        )
      }
      outputs={studio.renders.flatMap((render) => (render.output ? [render.output] : []))}
      wrongType={STUDIO_COPY.controls.uploadWrongTypeByKind[slot.kind]}
      onPick={(item) => studio.addInput(item.id, slot.role)}
      onRemove={studio.removeInput}
      onClose={onClose}
    />
  );
}

export function AssetPickerBody({
  studio,
  label,
  summary,
  kinds,
  autoSelectUpload,
  max,
  excludeId,
  selectedIds = new Set<string>(),
  outputs = [],
  wrongType,
  onPick,
  onRemove,
  onClose,
}: PickerProps) {
  const { user, loading: sessionLoading } = useSessionUser();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<MediaSourceFilter>("all");
  const [uploads, setUploads] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const page = source === "viral" ? null : source === "favorites" ? studio.favoritePage : studio.assetPage;
  const start = page?.start;
  useEffect(() => {
    void start?.();
  }, [start]);
  const hasMore = Boolean(page?.cursor);
  const loadingMore = page?.loading || (!!start && !page?.retry);
  const retry = page?.retry;
  const sentinelRef = useInfiniteScroll(() => void page?.loadMore(), {
    rootMargin: "0px",
    enabled: hasMore && !loadingMore && !retry,
    rearmOn: `${page?.cursor}:${source}`,
  });
  const favoriteIds = new Set(studio.favorites.map((asset) => asset.id));
  const uploadedIds = new Set(uploads.map((asset) => asset.id));
  const seeded =
    uploads.length > 0 ? [...uploads, ...studio.assets.filter((asset) => !uploadedIds.has(asset.id))] : studio.assets;
  const seededIds = new Set(seeded.map((asset) => asset.id));
  const allAssets = [...outputs.filter((asset) => !seededIds.has(asset.id)), ...seeded];
  const kindAssets = allAssets.filter((asset) => kinds.includes(asset.kind));
  const kindFavorites = studio.favorites.filter((asset) => kinds.includes(asset.kind));
  const kindPresets = studio.presets.filter((asset) => kinds.includes(asset.kind));
  const assetIds = new Set(kindAssets.map((asset) => asset.id));
  const kindAll = [...kindPresets.filter((asset) => !assetIds.has(asset.id)), ...kindAssets];
  const matchingKind = source === "favorites" ? kindFavorites : source === "viral" ? kindPresets : kindAll;
  const matches = source === "viral" ? matchingKind : filterAssets(matchingKind, source, favoriteIds);
  const options = excludeId ? matches.filter((item) => item.id !== excludeId) : matches;
  // Reserve the first page before the lazy request starts. Keep each pulse
  // mounted until the corresponding thumbnail has actually loaded.
  const waiting = loadingMore || (!options.length && hasMore && !retry);
  const count = waiting
    ? options.length && !start
      ? options.length + 4
      : Math.max(MEDIA_PAGE_SIZE, options.length)
    : options.length;
  const full = selectedIds.size >= max;

  async function upload(file: File | undefined) {
    if (!file || uploading) return;

    if (sessionLoading) return;

    if (!user) {
      studio.signIn();
      return;
    }

    setUploadError(null);

    if (!kinds.some((kind) => file.type.startsWith(kind + "/"))) {
      setUploadError(wrongType);
      return;
    }

    const input = fileInputRef.current;
    setUploading(true);
    const result = await uploadAssetFile(file).catch(() => ({
      ok: false as const,
      message: STUDIO_COPY.controls.uploadFailed,
    }));
    if (!input?.isConnected) return;
    setUploading(false);

    if (!result.ok) {
      setUploadError(result.message || STUDIO_COPY.controls.uploadFailed);
      return;
    }

    studio.addAsset(result.item);
    setUploads((current) => [result.item, ...current]);
    if (max > 1) setSource("uploaded");

    if (max === 1 || autoSelectUpload) {
      onPick(result.item, file.name);
      onClose();
    }
  }

  const onlyKind = kinds.length === 1 ? kinds[0] : undefined;
  const emptyUploads = onlyKind && source === "uploaded" && !options.length && !hasMore && !loadingMore && !retry;
  const uploadTile = (
    <button
      type="button"
      onClick={() => fileInputRef.current?.click()}
      disabled={uploading || (autoSelectUpload && full)}
      className={cn(
        "flex aspect-square shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dotted border-border bg-surface-inset text-foreground transition-colors hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-foreground disabled:cursor-wait disabled:opacity-60",
        emptyUploads && "size-22",
      )}
    >
      <CloudArrowUp weight="bold" className="size-6 text-brand" />
      <span className="text-xs">{uploading ? STUDIO_COPY.controls.uploading : STUDIO_COPY.controls.upload}</span>
    </button>
  );

  return (
    <div role="region" aria-label={label} className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-start justify-between gap-3 px-4 pb-3 lg:pt-4">
        <div>
          <p className="text-xs font-medium">{label}</p>
          {summary && <p className="mt-0.5 text-2xs leading-relaxed text-muted-foreground">{summary}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="hidden lg:grid size-11 lg:size-7 pointer-coarse:size-11 shrink-0 place-items-center rounded-lg text-foreground transition-colors hover:bg-surface-hover"
        >
          <X weight="regular" className="size-4" />
        </button>
      </div>

      <Tabs
        value={source}
        onValueChange={(value) => setSource(value as MediaSourceFilter)}
        className="min-h-0 flex-1 gap-2"
      >
        <div className="no-scrollbar mx-4 shrink-0 overflow-x-auto max-lg:-my-0.5 max-lg:py-0.5">
          <TabsList
            activeValue={source}
            aria-label={ASSETS_COPY.sourceFilterLabel}
            className="flex w-full justify-start"
          >
            {PICKER_SOURCE_FILTERS.map(({ value, label: tabLabel }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="flex-auto px-1 text-muted-foreground transition-colors max-[23rem]:px-0.5 sm:px-2"
              >
                {tabLabel}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value={source} className="flex min-h-0 flex-col text-inherit">
          {uploadError ? (
            <p role="alert" className="px-4 pt-3 text-2xs leading-relaxed text-danger">
              {uploadError}
            </p>
          ) : null}

          {emptyUploads ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              <PickerMessage
                visual={uploadTile}
                title={STUDIO_COPY.controls.noUploadsByKind[onlyKind]}
                body={STUDIO_COPY.controls.noUploadsBodyByKind[onlyKind]}
              >
                <ExploreAssetsLink />
              </PickerMessage>
            </div>
          ) : options.length > 0 || source === "all" || source === "uploaded" || loadingMore || retry || hasMore ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <div
                key={source}
                className="grid min-h-0 flex-1 auto-rows-max grid-cols-3 content-start gap-2 overflow-y-auto px-4 pb-4 pt-1 sm:grid-cols-4"
              >
                {source === "uploaded" || source === "all" ? uploadTile : null}
                {Array.from({ length: count }, (_, index) => {
                  const asset = options[index];
                  const selected = !!asset && selectedIds.has(asset.id);

                  return (
                    <PickerAssetButton
                      key={index}
                      asset={asset}
                      selected={selected}
                      disabled={uploading || (!selected && full)}
                      onSelect={() => {
                        if (!asset) return;
                        if (selected) {
                          onRemove?.(asset.id);
                          return;
                        }

                        onPick(asset);
                        if (max === 1) onClose();
                      }}
                    />
                  );
                })}
                {hasMore && !retry ? <div ref={sentinelRef} className="col-span-full h-6" /> : null}
              </div>
              {retry ? <MediaPageRetry onRetry={retry} /> : null}
            </div>
          ) : (
            <PickerEmpty source={source} canShowAll={source !== "favorites"} onShowAll={() => setSource("all")} />
          )}
        </TabsContent>
      </Tabs>
      <input
        ref={fileInputRef}
        type="file"
        accept={kinds.map((kind) => UPLOAD_ACCEPT[kind]).join(",")}
        className="hidden"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          void upload(file);
        }}
      />

      <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-1.5 lg:pb-2">
        <span className="text-2xs text-muted-foreground">
          {selectedIds.size} {STUDIO_COPY.controls.selected}
        </span>
        <Button type="button" size="lg" onClick={onClose}>
          {STUDIO_COPY.controls.done}
        </Button>
      </div>
    </div>
  );
}
