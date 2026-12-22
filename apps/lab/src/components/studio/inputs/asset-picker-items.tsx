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
import type { Icon } from "@phosphor-icons/react";

export function PickerMessage({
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

export function PickerEmpty({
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

export function AssetMedia({
  asset,
  sizes,
  hovered,
  ready = true,
  onError,
  skeleton = true,
}: {
  asset: MediaItem;
  sizes: string;
  hovered: boolean;
  ready?: boolean;
  onError?: () => void;
  skeleton?: boolean;
}) {
  return (
    <>
      <MediaPoster item={asset} alt={asset.title} sizes={sizes} onError={onError} skeleton={skeleton} />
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
  const remembered = useMediaLoaded(assetKey(asset));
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
        selected && "ring-2 ring-foreground/35",
        disabled && "cursor-not-allowed opacity-35",
      )}
    >
      <span className={cn("absolute inset-0 transition-opacity duration-200", loaded ? "opacity-100" : "opacity-0")}>
        <AssetMedia
          asset={asset}
          sizes="120px"
          hovered={hovered}
          ready={loaded}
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
