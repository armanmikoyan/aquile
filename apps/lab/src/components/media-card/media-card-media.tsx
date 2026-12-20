import { MediaKindBadge } from "@/components/media-card/media-kind-badge";
import { MediaPoster } from "@/components/media-poster";
import { VideoPlayer } from "@/components/video-player";
import type { MediaCardMediaProps } from "./types";

export function MediaCardMedia({ item, priority, skeleton, loaded, onError }: MediaCardMediaProps) {
  return (
    <>
      <MediaPoster item={item} priority={priority} skeleton={skeleton} onError={onError} />
      {item.kind === "video" ? (
        <VideoPlayer src={item.src} className="absolute inset-0 size-full object-cover" />
      ) : null}

      {loaded ? (
        <div className="absolute left-2.5 top-2.5">
          <MediaKindBadge kind={item.kind} />
        </div>
      ) : null}
    </>
  );
}
