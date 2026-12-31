"use client";

import { Skeleton } from "@/ui/skeleton";
import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
import type { MediaItem } from "@/lib/media/types";
import { MediaControls } from "./media-controls";

type MediaVideoProps = {
  item: MediaItem;
  autoPlay?: boolean;
  durationLabel?: string;
};

export function MediaVideo({ item, autoPlay = true, durationLabel }: MediaVideoProps) {
  const [fullscreenError, setFullscreenError] = useState(false);
  const [src, setSrc] = useState(item.src);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !autoPlay) return;
    // A delayed dialog mount can outlive the browser's user activation.
    void video.play()?.catch((error) => {
      if (videoRef.current !== video || error.name !== "NotAllowedError" || video.muted) return;
      video.muted = true;
      setMuted(true);
      void video.play()?.catch(() => {});
    });
  }, [autoPlay, src]);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) void video.play()?.catch(() => {});
    else video.pause();
  }

  function toggleMute() {
    const video = videoRef.current;
    if (muted && volume === 0) return changeVolume(1);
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

  async function fullscreen() {
    const frame = frameRef.current;
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!frame || !video) return;
    setFullscreenError(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (frame.requestFullscreen && document.fullscreenEnabled !== false) await frame.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      else setFullscreenError(true);
    } catch {
      setFullscreenError(true);
    }
  }

  return (
    <div ref={frameRef} className="relative z-10 flex size-full min-h-0 min-w-0 flex-col">
      <div className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center lg:p-5">
        {ready || failed ? null : (
          <Skeleton aria-hidden="true" data-media-skeleton className="absolute inset-0 lg:inset-5 lg:rounded-2xl" />
        )}
        <video
          key={src}
          ref={videoRef}
          src={src}
          poster={item.poster}
          muted={muted}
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
        <div className="mt-auto w-full shrink-0 px-2 pb-2 sm:px-3 sm:pb-3 lg:px-5">
          {fullscreenError && (
            <p role="status" className="text-center text-xs">
              Fullscreen is unavailable in this browser.
            </p>
          )}
          <MediaControls
            compact
            playing={playing}
            muted={muted}
            volume={volume}
            currentTime={currentTime}
            duration={duration}
            durationLabel={durationLabel ?? item.duration ?? "0:00"}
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
