"use client";

import { cn } from "cn";
import { useVideoPlayer } from "./hooks";
import type { VideoPlayerProps } from "./types";

/** A muted video that stays hidden over its poster until it has a frame, then shows at once. */
export function VideoPlayer({ src, poster, className, paused, onEnded, preload = "none" }: VideoPlayerProps) {
  const { videoRef, failed, setFailed, ready } = useVideoPlayer(paused);

  if (failed) return null;

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      aria-hidden
      tabIndex={-1}
      muted
      loop={!onEnded}
      onEnded={onEnded}
      playsInline
      disablePictureInPicture
      preload={preload}
      onError={() => setFailed(true)}
      className={cn(className, poster || ready ? "opacity-100" : "opacity-0")}
    />
  );
}
