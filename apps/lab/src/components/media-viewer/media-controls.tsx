"use client";

import {
  CornersOutIcon as Maximize,
  PauseIcon as Pause,
  PlayIcon as Play,
  SpeakerHighIcon as Volume2,
  SpeakerSlashIcon as VolumeX,
} from "@phosphor-icons/react/ssr";
import { cn } from "cn";

const ICON_BUTTON =
  "grid size-8 shrink-0 place-items-center rounded-lg text-foreground/65 transition-colors hover:bg-surface-hover hover:text-brand hover:backdrop-blur-xl";

function formatClock(seconds: number) {
  const total = Math.max(0, Math.floor(seconds || 0));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;

  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

type FlatRangeProps = {
  value: number;
  max: number;
  label: string;
  onChange: (value: number) => void;
  className?: string;
};

function FlatRange({ value, max, label, onChange, className }: FlatRangeProps) {
  const progress = max > 0 ? Math.min(100, (value / max) * 100) : 0;

  return (
    <div className={cn("relative flex h-4 select-none items-center", className)}>
      <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-surface-hover">
        <div
          className="h-full rounded-full bg-brand shadow-[0_0_12px_var(--color-brand)]"
          style={{ width: `${progress}%` }}
        />
      </div>
      {progress > 0 ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 h-3 w-0.5 -translate-y-1/2 rounded-[1px] bg-brand shadow-[0_0_8px_var(--color-brand)]"
          style={{ left: `calc(${progress}% - 1px)` }}
        />
      ) : null}
      <input
        type="range"
        min={0}
        max={max || 0}
        step="0.01"
        value={Math.min(value, max || 0)}
        disabled={max <= 0}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={label}
        className="absolute inset-0 z-10 h-full w-full cursor-pointer appearance-none bg-transparent outline-none select-none focus:outline-none focus-visible:outline-none disabled:cursor-default [&::-moz-range-thumb]:size-0 [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:shadow-none [&::-moz-range-track]:bg-transparent [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:size-0 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:shadow-none"
      />
    </div>
  );
}

type MediaControlsProps = {
  playing: boolean;
  muted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  durationLabel: string;
  showVolume?: boolean;
  compact?: boolean;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onVolumeChange: (volume: number) => void;
  onSeek: (seconds: number) => void;
  onFullscreen?: () => void;
};

export function MediaControls({
  playing,
  muted,
  volume,
  currentTime,
  duration,
  durationLabel,
  showVolume = true,
  compact = false,
  onTogglePlay,
  onToggleMute,
  onVolumeChange,
  onSeek,
  onFullscreen,
}: MediaControlsProps) {
  return (
    <div
      className={cn(
        "bg-surface-inset text-foreground shadow-[0_1rem_3rem_-1rem_rgba(0,0,0,0.7)] backdrop-blur-2xl",
        compact ? "mx-auto max-w-lg rounded-lg px-1.5 py-0 [&_svg]:size-4 [&_button]:size-9" : "rounded-xl px-3 py-1.5",
      )}
    >
      <div className={cn("flex items-center", compact ? "gap-1" : "gap-2")}>
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={playing ? "Pause" : "Play"}
          className="grid size-9 shrink-0 place-items-center rounded-full text-brand transition-[background-color,backdrop-filter,transform] hover:bg-surface-hover hover:backdrop-blur-xl active:scale-95"
        >
          {playing ? <Pause weight="fill" className="size-5" /> : <Play weight="fill" className="size-5" />}
        </button>

        {showVolume ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "Unmute" : "Mute"}
              aria-pressed={muted}
              className={ICON_BUTTON}
            >
              {muted ? (
                <VolumeX weight="regular" className="size-5" />
              ) : (
                <Volume2 weight="regular" className="size-5" />
              )}
            </button>
            <FlatRange
              value={muted ? 0 : volume}
              max={1}
              label="Volume"
              onChange={onVolumeChange}
              className={compact ? "h-8 w-10 sm:w-14" : "w-14 sm:w-20"}
            />
          </div>
        ) : null}

        <span className="hidden w-9 shrink-0 text-right tabular-nums text-2xs text-foreground/55 sm:inline">
          {formatClock(currentTime)}
        </span>

        <FlatRange
          value={currentTime}
          max={duration}
          label="Seek"
          onChange={onSeek}
          className={cn("min-w-0 flex-1", compact && "h-8")}
        />

        <span className="shrink-0 tabular-nums text-2xs text-foreground/55">
          {duration > 0 ? formatClock(duration) : durationLabel}
        </span>

        {onFullscreen ? (
          <button type="button" onClick={onFullscreen} aria-label="Fullscreen" className={ICON_BUTTON}>
            <Maximize weight="regular" className="size-5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
