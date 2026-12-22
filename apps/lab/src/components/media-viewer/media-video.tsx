"use client";

import { Skeleton } from "@/ui/skeleton";
import { useRef, useState } from "react";
import { cn } from "cn";
import type { MediaItem } from "@/lib/media/types";
import { MediaControls } from "./media-controls";

type MediaVideoProps = {
  item: MediaItem;
  autoPlay?: boolean;
  showVolume?: boolean;
  durationLabel?: string;
};

export function MediaVideo({ item, autoPlay = true, showVolume = true, durationLabel }: MediaVideoProps) {
  const [src, setSrc] = useState(item.src);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(1);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) void video.play()?.catch(() => {});
    else video.pause();
  }

  function toggleMute() {
    const video = videoRef.current;
    const next = !muted;

    setMuted(next);
    if (video) video.muted = next;
  }

  function changeVolume(next: number) {
    const video = videoRef.current;
    const mutedNext = next <= 0;

    setVolume(next);
    setMuted(mutedNext);
    if (video) {
      video.volume = next;
      video.muted = mutedNext;
    }
  }

  function seek(seconds: number) {
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = seconds;
    setCurrentTime(seconds);
  }

  function fullscreen() {
    const frame = frameRef.current;
    if (!frame) return;

    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
      return;
    }

    void frame.requestFullscreen?.()?.catch(() => {});
  }

  return (
    <div ref={frameRef} className="relative z-10 flex size-full min-h-0 min-w-0 flex-col">
      <div className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center p-3 sm:p-5">
        {ready || failed ? null : (
          <Skeleton
            aria-hidden="true"
            data-media-skeleton
            className="absolute inset-3 rounded-xl sm:inset-5 sm:rounded-2xl"
          />
        )}
        <video
          key={src}
          ref={videoRef}
          src={src}
          poster={item.poster}
          muted={muted}
          autoPlay={autoPlay}
          loop
          playsInline
          disablePictureInPicture
          preload="auto"
          onClick={togglePlay}
          onDoubleClick={fullscreen}
          onLoadedData={() => setReady(true)}
          onLoadedMetadata={(event) => {
            const value = event.currentTarget.duration;

            setDuration(Number.isFinite(value) ? value : 0);
            event.currentTarget.volume = volume;
          }}
          onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => {
            if (item.fallbackSrc && src !== item.fallbackSrc) {
              setReady(false);
              setSrc(item.fallbackSrc);
              return;
            }

            setFailed(true);
          }}
          className={cn(
            "size-full max-w-full cursor-pointer object-contain transition-opacity duration-300 motion-reduce:transition-none",
            ready || failed ? "opacity-100" : "opacity-0",
          )}
        >
          <track kind="captions" />
        </video>
      </div>

      {failed ? null : (
        <div className="mt-auto shrink-0 px-3 pb-2 sm:px-5 sm:pb-3">
          <MediaControls
            playing={playing}
            muted={muted}
            volume={volume}
            currentTime={currentTime}
            duration={duration}
            durationLabel={durationLabel ?? item.duration ?? "0:00"}
            showVolume={showVolume}
            onTogglePlay={togglePlay}
            onToggleMute={toggleMute}
            onVolumeChange={changeVolume}
            onSeek={seek}
            onFullscreen={fullscreen}
          />
        </div>
      )}
    </div>
  );
}
