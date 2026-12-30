"use client";

import { useMediaViewer } from "@/components/media-viewer";
import { MediaPoster } from "@/components/media-poster";
import { HOME_POSTER_SIZES } from "@/components/media-poster/constants";
import { GridPreview } from "@/components/video-player/grid-preview";
import { cn } from "cn";
import type { HomeMediaTileProps } from "./types";

export function HomeMediaTile({ item, sizes = HOME_POSTER_SIZES, className, ratio }: HomeMediaTileProps) {
  const { openMedia } = useMediaViewer();
  const tileAspect = ratio === null ? undefined : (ratio ?? item.aspect);

  return (
    <button
      type="button"
      aria-label={`View ${item.title}`}
      onClick={() => openMedia(item)}
      style={tileAspect ? { aspectRatio: tileAspect } : undefined}
      className={cn(
        "group relative block cursor-pointer focus-visible:ring-2 focus-visible:ring-brand w-full overflow-hidden rounded-sm sm:rounded-xl",
        className,
      )}
    >
      <MediaPoster item={item} sizes={sizes} immediate fetchPriority="low" />
      {item.kind === "video" ? <GridPreview src={item.previewSrc ?? item.src} largeSrc={item.largePreviewSrc} /> : null}
    </button>
  );
}
