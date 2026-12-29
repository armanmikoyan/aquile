import { MediaPoster } from "@/components/media-poster";
import { VideoPlayer } from "@/components/video-player";
import type { MediaCardMediaProps } from "./types";

export function MediaCardMedia({ item, priority, skeleton, onError }: MediaCardMediaProps) {
  return (
    <>
      <MediaPoster item={item} priority={priority} skeleton={skeleton} onError={onError} />
      {item.kind === "video" ? (
        <VideoPlayer src={item.previewSrc ?? item.src} className="absolute inset-0 size-full object-cover" />
      ) : null}
    </>
  );
}
