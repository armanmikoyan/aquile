"use client";

import { useCallback, useState } from "react";
import { useMediaViewer } from "@/components/media-viewer";
import { MediaPoster } from "@/components/media-poster";
import { HOME_POSTER_SIZES } from "@/components/media-poster/constants";
import { VideoPlayer } from "@/components/video-player";
import { cn } from "cn";
import type { HomeMediaTileProps } from "./types";

export function HomeMediaTile({ item, sizes = HOME_POSTER_SIZES, className, ratio }: HomeMediaTileProps) {
  const { openMedia } = useMediaViewer();
  const tileAspect = ratio === null ? undefined : (ratio ?? item.aspect);
  const [nearby, setNearby] = useState(false);

  const observeTile = useCallback(
    (element: HTMLButtonElement | null) => {
      if (item.kind !== "video" || !element) return;
      if (typeof IntersectionObserver === "undefined") {
        setNearby(true);
        return;
      }

      // Mount the player just before scrolling into view. Its own observer
      // still controls playback, so offscreen clips do not start streaming.
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          setNearby(true);
        },
        { rootMargin: "240px 0px" },
      );
      observer.observe(element);
      return () => observer.disconnect();
    },
    [item.kind],
  );

  return (
    <button
      type="button"
      ref={observeTile}
      aria-label={`View ${item.title}`}
      onClick={() => openMedia(item)}
      style={tileAspect ? { aspectRatio: tileAspect } : undefined}
      className={cn(
        "group relative block cursor-pointer focus-visible:ring-2 focus-visible:ring-brand w-full overflow-hidden rounded-sm sm:rounded-xl",
        className,
      )}
    >
      <MediaPoster item={item} sizes={sizes} immediate fetchPriority="low" />
      {item.kind === "video" && nearby ? (
        <VideoPlayer src={item.previewSrc ?? item.src} className="absolute inset-0 size-full object-cover" />
      ) : null}
    </button>
  );
}
