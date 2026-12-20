"use client";

import Image from "next/image";
import { POSTER_FIRST_FRAME } from "@/components/media-poster/constants";
import type { MediaItem } from "@/lib/media/types";

/**
 * The asset's own colors, blurred into a frosted surface. Rendered straight
 * from the poster (or the video's first frame) with no fade so the backdrop is
 * already there the moment the viewer opens.
 */
export function MediaFrost({ item }: { item: MediaItem }) {
  if (item.kind === "audio") return null;

  const mediaClass = "absolute inset-0 size-full scale-110 object-cover blur-3xl saturate-150 opacity-45";

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {item.poster ? (
        <Image
          src={item.poster}
          alt=""
          fill
          priority
          unoptimized
          sizes="(min-width: 1024px) 50vw, 100vw"
          className={mediaClass}
        />
      ) : item.src ? (
        <video
          aria-hidden
          src={`${item.src}${POSTER_FIRST_FRAME}`}
          muted
          playsInline
          preload="auto"
          className={mediaClass}
        />
      ) : null}
      <div className="absolute inset-0 bg-background/60" />
    </div>
  );
}
