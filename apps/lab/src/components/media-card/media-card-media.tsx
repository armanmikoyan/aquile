import { GridPreview } from "@/components/video-player/grid-preview";
import { MediaPoster } from "@/components/media-poster";
import type { MediaCardMediaProps } from "./types";

export function MediaCardMedia({ item, priority, skeleton, onError }: MediaCardMediaProps) {
  return (
    <>
      <MediaPoster item={item} priority={priority} skeleton={skeleton} onError={onError} />
      {item.kind === "video" ? <GridPreview src={item.previewSrc ?? item.src} /> : null}
    </>
  );
}
