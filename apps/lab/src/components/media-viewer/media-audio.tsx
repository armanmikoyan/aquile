"use client";

import { WaveformIcon as Waveform } from "@phosphor-icons/react/ssr";
import { useRef, useState } from "react";
import { StudioAudioWave } from "@/components/studio/studio-audio-wave";
import type { MediaItem } from "@/lib/media/types";
import { MediaControls } from "./media-controls";

type MediaAudioProps = {
  item: MediaItem;
  durationLabel?: string;
};

export function MediaAudio({ item, durationLabel }: MediaAudioProps) {
  const [src, setSrc] = useState(item.src);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) void audio.play()?.catch(() => {});
    else audio.pause();
  }

  function toggleMute() {
    const audio = audioRef.current;
    const next = !muted;

    setMuted(next);
    if (audio) audio.muted = next;
  }

  function changeVolume(next: number) {
    const audio = audioRef.current;
    const mutedNext = next <= 0;

    setVolume(next);
    setMuted(mutedNext);
    if (audio) {
      audio.volume = next;
      audio.muted = mutedNext;
    }
  }

  function seek(seconds: number) {
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = seconds;
    setCurrentTime(seconds);
  }

  return (
    <div className="relative z-10 flex size-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-8 px-6">
        <span className="grid size-12 place-items-center rounded-full border border-transparent bg-surface-inset text-foreground/70 backdrop-blur-xl">
          <Waveform weight="bold" className="size-5" />
        </span>
        <StudioAudioWave className="w-full max-w-2xl opacity-80" />
      </div>

      {failed ? null : (
        <div className="shrink-0 px-3 pb-3 sm:px-5 sm:pb-5">
          <MediaControls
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
          />
        </div>
      )}

      <audio
        key={src}
        ref={audioRef}
        src={src}
        muted={muted}
        preload="metadata"
        onLoadedMetadata={(event) => {
          const value = event.currentTarget.duration;

          setDuration(Number.isFinite(value) ? value : 0);
          event.currentTarget.volume = volume;
        }}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          if (item.fallbackSrc && src !== item.fallbackSrc) {
            setSrc(item.fallbackSrc);
            return;
          }

          setFailed(true);
        }}
        className="hidden"
      >
        <track kind="captions" />
      </audio>
    </div>
  );
}
