"use client";

import { useState } from "react";
import { cn } from "cn";
import type { MediaItem } from "@/lib/media/types";

/** Plays a reference video in place, fading in only once its first frame is ready. */
export function ReferenceHoverVideo({ asset, className }: { asset: MediaItem; className?: string }) {
  const [ready, setReady] = useState(false);

  return (
    <video
      aria-hidden
      data-testid="reference-hover-video"
      src={asset.src}
      poster={asset.poster}
      autoPlay
      muted
      loop
      playsInline
      disablePictureInPicture
      preload="metadata"
      onLoadedData={() => setReady(true)}
      className={cn(
        "pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-200 motion-reduce:transition-none",
        ready ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
}
