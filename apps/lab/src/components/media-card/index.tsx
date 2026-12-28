"use client";

import { assetKey } from "@/lib/media/utils";
import { cn } from "cn";
import { useState } from "react";
import { useMediaLoaded } from "@/components/media-cache";
import { useMediaViewer } from "@/components/media-viewer";
import { MediaCardMedia } from "./media-card-media";
import { MediaCardOverlay } from "./media-card-overlay";
import type { MediaCardProps } from "./types";

export function MediaCard({
  item,
  className,
  aspect,
  fill = false,
  priority = false,
  skeleton = true,
  showRecreate,
  favorite,
  onFavoriteChange,
}: MediaCardProps) {
  const remembered = useMediaLoaded(assetKey(item));
  const [failed, setFailed] = useState(false);
  const { openMedia } = useMediaViewer();
  const loaded = item.kind === "audio" || remembered || failed;

  return (
    <article className={cn("group relative overflow-hidden rounded-xl bg-surface", className)}>
      <div
        className={cn("relative w-full overflow-hidden", fill ? "h-full" : "aspect-3/4")}
        style={!fill && aspect ? { aspectRatio: aspect } : undefined}
      >
        <MediaCardMedia item={item} priority={priority} skeleton={skeleton} onError={() => setFailed(true)} />
        <button
          type="button"
          aria-label={`View ${item.title}`}
          onClick={() => openMedia(item, { favorite })}
          className="absolute inset-0 z-[1] rounded-xl focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:ring-inset focus-visible:outline-none"
        />
        <MediaCardOverlay
          showRecreate={showRecreate && item.kind !== "image"}
          item={item}
          loaded={loaded}
          favorite={favorite}
          onFavoriteChange={onFavoriteChange}
        />
      </div>
    </article>
  );
}
