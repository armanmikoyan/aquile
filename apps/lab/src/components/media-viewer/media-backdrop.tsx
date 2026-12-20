"use client";

import { MediaFrost } from "./media-frost";
import type { MediaItem } from "@/lib/media/types";

export function MediaBackdrop({ item }: { item: MediaItem }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 isolate overflow-hidden bg-background">
      {item.kind === "audio" ? <div className="absolute inset-0 bg-surface" /> : <MediaFrost item={item} />}
    </div>
  );
}
