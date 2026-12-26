"use client";

import { assetKey } from "@/lib/media/utils";
import { useState, type ReactNode } from "react";
import { Link } from "@/components/link";
import { MediaPoster } from "@/components/media-poster";
import { MediaSkeleton } from "@/components/media-skeleton";
import { useMediaLoaded } from "@/components/media-cache";
import {
  ArrowUpRightIcon as ArrowUpRight,
  CheckIcon as Check,
  FireIcon as Fire,
  HeartIcon as Heart,
  ImagesIcon as Images,
  PlayIcon as Play,
} from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { cn } from "cn";
import { ReferenceHoverVideo } from "@/components/media-reference/hover-video";
import type { MediaSourceFilter } from "@/lib/media/types";
import { STUDIO_COPY } from "../constants";
import type { MediaItem } from "@/lib/media/types";

export function PickerMessage({
  visual,
  title,
  body,
  children,
}: {
  visual: ReactNode;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center px-4 py-5 text-center">
      {visual}
      <h3 className="mt-3 text-xl tracking-tight">{title}</h3>
      <p className="mt-1 max-w-xs text-balance text-sm leading-relaxed text-muted-foreground">{body}</p>
      {children ? <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{children}</div> : null}
    </div>
  );
}

export function ExploreAssetsLink() {
  return (
    <Button asChild variant="secondary" size="sm">
      <Link href="/explore">
        <ArrowUpRight weight="bold" className="size-3.5" />
        {STUDIO_COPY.controls.explore}
      </Link>
    </Button>
  );
}

export function PickerEmpty({
  source,
  canShowAll,
  onShowAll,
}: {
  source: MediaSourceFilter;
  canShowAll: boolean;
  onShowAll: () => void;
}) {
  const favorites = source === "favorites";
  const viral = source === "viral";
  const { controls } = STUDIO_COPY;
  const [title, body] = favorites
    ? [controls.noFavorites, controls.noFavoritesBody]
    : viral
      ? [controls.noViral, controls.noViralBody]
      : source === "all"
        ? [controls.noAssets, controls.noAssetsBody]
        : [controls.noMatches, controls.noMatchesBody];
  const Icon = favorites ? Heart : viral ? Fire : Images;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <PickerMessage
        visual={<Icon aria-hidden weight="duotone" className="size-9 shrink-0 text-brand" />}
        title={title}
        body={body}
      >
        <ExploreAssetsLink />
        {canShowAll ? (
          <Button variant="secondary" size="sm" onClick={onShowAll}>
            {STUDIO_COPY.controls.showAll}
          </Button>
        ) : null}
      </PickerMessage>
    </div>
  );
}

export function AssetMedia({
  asset,
  sizes,
  hovered,
  ready = true,
  onError,
  skeleton = true,
  priority = false,
}: {
  asset: MediaItem;
  sizes: string;
  hovered: boolean;
  ready?: boolean;
  onError?: () => void;
  skeleton?: boolean;
  priority?: boolean;
}) {
  return (
    <>
      <MediaPoster
        priority={priority}
        item={asset}
        alt={asset.title}
        sizes={sizes}
        onError={onError}
        skeleton={skeleton}
      />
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

export function PickerAssetButton({
  asset,
  priority,
  selected,
  disabled,
  onSelect,
}: {
  asset?: MediaItem;
  priority: boolean;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [failed, setFailed] = useState<string>();
  const remembered = useMediaLoaded(asset && assetKey(asset));
  const loaded = !!asset && (asset.kind === "audio" || remembered || failed === asset.id);

  return (
    <button
      type="button"
      aria-hidden={!asset || undefined}
      data-picker-skeleton={!asset || undefined}
      aria-label={asset?.title}
      aria-pressed={selected}
      disabled={!asset || disabled}
      onClick={onSelect}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className={cn(
        "group relative aspect-square overflow-hidden rounded-lg bg-surface-raised transition-shadow",
        selected && "ring-2 ring-foreground/35",
        asset && disabled && "cursor-not-allowed opacity-35",
      )}
    >
      {asset ? (
        <span
          key={asset.id}
          className={cn("absolute inset-0 transition-opacity duration-200", loaded ? "opacity-100" : "opacity-0")}
        >
          <AssetMedia
            asset={asset}
            sizes="120px"
            hovered={hovered}
            ready={loaded}
            onError={() => setFailed(asset.id)}
            priority={priority}
            skeleton={false}
          />
        </span>
      ) : null}
      {!loaded ? <MediaSkeleton /> : null}
      {selected ? (
        <span className="absolute right-1.5 top-1.5 grid size-4.5 place-items-center rounded-full bg-foreground text-background">
          <Check weight="bold" className="size-2.5" />
        </span>
      ) : null}
    </button>
  );
}
