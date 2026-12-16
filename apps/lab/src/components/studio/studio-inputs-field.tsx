"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Link } from "@/components/link";
import { MediaPoster } from "@/components/media-poster";
import { MediaSkeleton } from "@/components/media-skeleton";
import { useMarkMediaLoaded, useMediaLoaded } from "@/components/media-cache";
import {
  ArrowUpRightIcon as ArrowUpRight,
  CheckIcon as Check,
  CloudArrowUpIcon as CloudArrowUp,
  FireIcon as Fire,
  HeartIcon as Heart,
  ImagesIcon as Images,
  PlayIcon as Play,
  PlusIcon as Plus,
  XIcon as X,
} from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { SearchInput } from "@/ui/search-input";
import { useLoginHref, useSessionUser } from "@/components/auth/hooks";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { cn } from "cn";
import { AssetsSourceFilter } from "@/components/assets/assets-source-filter";
import { ReferenceHoverVideo } from "@/components/media-reference/hover-video";
import { uploadAssetFile } from "@/components/assets/upload";
import { ASSETS_COPY } from "@/components/assets/constants";
import { StudioFieldBadge } from "./studio-field-badge";
import { countSources, filterAssets } from "@/components/assets/utils";
import type { MediaSourceFilter } from "@/components/media-card/types";
import { STUDIO_COPY } from "./constants";
import { referenceEntries, slotHint, slotLabel } from "./utils";
import type { MediaItem } from "@/components/media-card/types";
import type { Icon } from "@phosphor-icons/react";
import type { InputRole, InputSlot, StudioScopedProps } from "./types";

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

function pickerAnchor(rect: DOMRect) {
  const gap = 12;
  const isMobile = window.innerWidth < 1024;
  const width = isMobile ? window.innerWidth - gap * 2 : Math.min(560, window.innerWidth - rect.right - gap * 2);
  const left = isMobile ? gap : rect.right + gap;
  const top = isMobile ? gap : Math.max(gap, rect.top);
  const height = isMobile
    ? Math.min(560, window.innerHeight - gap * 2)
    : Math.min(560, Math.max(240, window.innerHeight - top - gap));

  return { left, top, width, height };
}

function PickerMessage({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon: Icon;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center px-6 pb-8 text-center">
      <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-inset text-muted-foreground">
        <Icon weight="bold" className="relative size-5" />
      </span>
      <p className="mt-4 text-sm font-medium">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">{body}</p>
      {children ? (
        <div className="pointer-events-auto mt-4 flex flex-wrap items-center justify-center gap-2">{children}</div>
      ) : null}
    </div>
  );
}

function PickerEmpty({
  source,
  favoritesEmpty,
  viralEmpty,
  searching,
  canShowAll,
  onShowAll,
}: {
  source: MediaSourceFilter;
  favoritesEmpty: boolean;
  viralEmpty: boolean;
  searching: boolean;
  canShowAll: boolean;
  onShowAll: () => void;
}) {
  const favorites = source === "favorites";
  const viral = source === "viral";
  const title = favorites
    ? favoritesEmpty
      ? STUDIO_COPY.controls.noFavorites
      : STUDIO_COPY.controls.noFavoriteMatches
    : viral
      ? viralEmpty
        ? STUDIO_COPY.controls.noViral
        : STUDIO_COPY.controls.noMatches
      : searching || source !== "all"
        ? STUDIO_COPY.controls.noMatches
        : STUDIO_COPY.controls.noAssets;
  const body = favorites
    ? favoritesEmpty
      ? STUDIO_COPY.controls.noFavoritesBody
      : STUDIO_COPY.controls.noFavoriteMatchesBody
    : viral
      ? viralEmpty
        ? STUDIO_COPY.controls.noViralBody
        : STUDIO_COPY.controls.noMatchesBody
      : searching || source !== "all"
        ? STUDIO_COPY.controls.noMatchesBody
        : STUDIO_COPY.controls.noAssetsBody;

  return (
    <div className="flex min-h-0 flex-1">
      <PickerMessage icon={favorites ? Heart : viral ? Fire : Images} title={title} body={body}>
        <Button asChild size="sm">
          <Link href="/explore">
            <ArrowUpRight weight="bold" className="size-3.5" />
            {STUDIO_COPY.controls.explore}
          </Link>
        </Button>
        {canShowAll ? (
          <Button variant="quiet" size="sm" onClick={onShowAll}>
            {STUDIO_COPY.controls.showAll}
          </Button>
        ) : null}
      </PickerMessage>
    </div>
  );
}

function AssetMedia({
  asset,
  sizes,
  hovered,
  ready = true,
  onLoad,
  onError,
  skeleton = true,
}: {
  asset: MediaItem;
  sizes: string;
  hovered: boolean;
  ready?: boolean;
  onLoad?: () => void;
  onError?: () => void;
  skeleton?: boolean;
}) {
  return (
    <>
      <MediaPoster item={asset} alt={asset.title} sizes={sizes} onLoad={onLoad} onError={onError} skeleton={skeleton} />
      {asset.kind === "video" && hovered ? <ReferenceHoverVideo asset={asset} /> : null}
      {asset.kind === "video" && ready ? (
        <span className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="grid size-7 place-items-center rounded-full bg-background/40 text-foreground backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-0 group-focus-visible:opacity-0">
            <Play weight="fill" className="size-3.5 fill-current" />
          </span>
        </span>
      ) : null}
    </>
  );
}

function AssetThumb({ asset, onRemove }: { asset: MediaItem; onRemove: () => void }) {
  const [hovered, setHovered] = useState(false);
  const [failed, setFailed] = useState(false);
  const remembered = useMediaLoaded(asset.id);
  const markLoaded = useMarkMediaLoaded();
  const loaded = asset.kind === "audio" || remembered || failed;

  return (
    <div
      className="group relative size-17.5 overflow-hidden rounded-lg bg-surface-raised"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <AssetMedia
        asset={asset}
        sizes="70px"
        hovered={hovered}
        ready={loaded}
        onLoad={() => markLoaded(asset.id)}
        onError={() => setFailed(true)}
      />
      <button
        type="button"
        onClick={onRemove}
        className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-background/55 text-foreground/85 transition-colors hover:bg-background/75 hover:text-foreground"
        aria-label={`${STUDIO_COPY.controls.remove} ${asset.title}`}
      >
        <X weight="bold" className="size-3" />
      </button>
    </div>
  );
}

function PickerAssetButton({
  asset,
  selected,
  disabled,
  onSelect,
}: {
  asset: MediaItem;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [failed, setFailed] = useState(false);
  const remembered = useMediaLoaded(asset.id);
  const markLoaded = useMarkMediaLoaded();
  const loaded = asset.kind === "audio" || remembered || failed;

  return (
    <button
      type="button"
      aria-label={asset.title}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className={cn(
        "group relative aspect-square overflow-hidden rounded-lg bg-surface-raised transition-all",
        selected && "ring-2 ring-ring/35",
        disabled && "cursor-not-allowed opacity-35",
      )}
    >
      <span className={cn("absolute inset-0 transition-opacity duration-200", loaded ? "opacity-100" : "opacity-0")}>
        <AssetMedia
          asset={asset}
          sizes="120px"
          hovered={hovered}
          ready={loaded}
          onLoad={() => markLoaded(asset.id)}
          onError={() => setFailed(true)}
          skeleton={false}
        />
      </span>
      {!loaded ? <MediaSkeleton /> : null}
      {selected ? (
        <span className="absolute right-1.5 top-1.5 grid size-4.5 place-items-center rounded-full bg-foreground text-background">
          <Check weight="bold" className="size-2.5" />
        </span>
      ) : null}
    </button>
  );
}

function InputSlotRow({
  studio,
  slot,
  open,
  onOpen,
  onClose,
}: StudioScopedProps & { slot: InputSlot; open: boolean; onOpen: () => void; onClose: () => void }) {
  const addRef = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const task = studio.task;
  const selected = referenceEntries(studio.inputs, [...studio.assets, ...studio.favorites], studio.presets).filter(
    (reference) => reference.input.role === slot.role,
  );
  const full = selected.length >= slot.max;
  const missing = slot.min > 0 && selected.length < slot.min && studio.validation.inputs.includes(slot.role);

  useEffect(() => {
    if (!open) return;

    const update = () => {
      const rect = addRef.current?.getBoundingClientRect();
      if (rect) setAnchor(pickerAnchor(rect));
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);

    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open]);

  if (!task) return null;

  return (
    <div key={`${slot.role}-${studio.validation.version}`} className={cn("mt-4 first:mt-3", missing && "field-shake")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-foreground/90">{slotLabel(task, slot.role)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{slotHint(task, slot.role)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="font-mono text-[0.6875rem] text-muted-foreground">
            {selected.length}/{slot.max}
          </span>
          <StudioFieldBadge required={slot.min > 0} missing={missing} />
        </div>
      </div>
      <div className="relative mt-2 flex flex-wrap gap-2">
        <button
          ref={addRef}
          type="button"
          data-studio-input-add
          onClick={() => {
            const rect = addRef.current?.getBoundingClientRect();
            if (rect) setAnchor(pickerAnchor(rect));
            onOpen();
          }}
          disabled={full}
          aria-label={`${STUDIO_COPY.controls.addReference}: ${slotLabel(task, slot.role)}`}
          className="flex size-17.5 flex-col items-center justify-center gap-1.5 rounded-lg bg-surface-inset text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface-hover disabled:hover:text-muted-foreground"
        >
          <Plus weight="bold" className="size-3.5" />
          <span className="text-xs">{STUDIO_COPY.controls.add}</span>
        </button>
        {selected.map(({ asset }) => (
          <AssetThumb key={asset.id} asset={asset} onRemove={() => studio.removeInput(asset.id)} />
        ))}
        {open && anchor
          ? createPortal(
              <>
                <div aria-hidden className="fixed inset-0 z-40" />
                <div
                  data-studio-picker
                  style={{
                    position: "fixed",
                    left: anchor.left,
                    top: anchor.top,
                    width: anchor.width,
                    height: anchor.height,
                  }}
                  className="z-50 flex flex-col overflow-hidden rounded-lg bg-surface-inset shadow-2xl"
                >
                  <AssetPickerContent studio={studio} slot={slot} onClose={onClose} />
                </div>
              </>,
              document.body,
            )
          : null}
      </div>
    </div>
  );
}

function AssetPickerContent({ studio, slot, onClose }: StudioScopedProps & { slot: InputSlot; onClose: () => void }) {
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

    setUploads((current) => [result.item, ...current]);
    setSource("uploaded");
    setQuery("");
    router.refresh();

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
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {slotHint(task, slot.role)} Choose up to {slot.max} from your assets.
          </p>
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

export function StudioInputsField({ studio }: StudioScopedProps) {
  const [openRole, setOpenRole] = useState<InputRole | null>(null);

  useEffect(() => {
    if (!openRole) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;

      if (!target || target.closest("[data-studio-picker]") || target.closest("[data-studio-input-add]")) return;

      setOpenRole(null);
    };

    document.addEventListener("pointerdown", onPointerDown);

    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [openRole]);

  if (!studio.taskFields.inputs || studio.taskSlots.length === 0) return null;

  return (
    <div className="relative mt-5">
      <p className="flex items-center gap-1.5 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        <Images weight="bold" className="size-3.5" />
        {STUDIO_COPY.controls.library}
      </p>
      {studio.taskSlots.map((slot) => (
        <InputSlotRow
          key={slot.role}
          studio={studio}
          slot={slot}
          open={openRole === slot.role}
          onOpen={() => setOpenRole((current) => (current === slot.role ? null : slot.role))}
          onClose={() => setOpenRole(null)}
        />
      ))}
    </div>
  );
}
