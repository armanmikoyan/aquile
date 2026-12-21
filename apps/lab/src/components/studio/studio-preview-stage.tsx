"use client";

import { useReducedMotion } from "motion/react";
import { MediaPoster } from "@/components/media-poster";
import { cn } from "cn";
import { MediaAudio } from "@/components/media-viewer/media-audio";
import { MediaVideo } from "@/components/media-viewer/media-video";
import { STUDIO_PREVIEW_SIZES } from "./constants";
import { StudioAudioWave } from "./studio-audio-wave";
import { StudioPreviewEmpty } from "./studio-preview-empty";
import { formatDuration } from "./utils";
import type { StudioScopedProps, StudioState } from "./types";
import type { StudioTake } from "@/lib/catalog/types";
import type { MediaItem } from "@/lib/media/types";

type StudioPreviewMediaProps = {
  studio: StudioState;
  item: StudioTake | null;
};

function playableItem(item: StudioTake | null): MediaItem | null {
  return item && "src" in item && item.src ? item : null;
}

function StudioPreviewMedia({ studio, item }: StudioPreviewMediaProps) {
  const reduceMotion = useReducedMotion();
  const media = playableItem(item);
  const isAudio = studio.isAudio || item?.kind === "audio";
  const settings = studio.activeRender?.settings;
  const durationLabel = settings
    ? settings.durationSeconds === null
      ? undefined
      : formatDuration(settings.durationSeconds)
    : studio.durationLabel;

  if (!item) {
    return (
      <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-lg bg-surface shadow-[0_1.875rem_6.25rem_-2.5rem_rgba(0,0,0,0.9)] xl:aspect-auto xl:h-full">
        <StudioPreviewEmpty mode={studio.mode} task={studio.task} taskLabel={studio.taskLabel} />
      </div>
    );
  }

  if (isAudio && !media) {
    return (
      <div className="relative mx-auto flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg bg-surface px-8 shadow-[0_1.875rem_6.25rem_-2.5rem_rgba(0,0,0,0.9)] sm:px-12 xl:aspect-auto xl:h-full">
        <StudioAudioWave className="w-full max-w-140 opacity-80" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative mx-auto flex aspect-[4/3] w-full min-w-0 flex-col overflow-hidden rounded-lg bg-surface shadow-[0_1.875rem_6.25rem_-2.5rem_rgba(0,0,0,0.9)] xl:aspect-auto xl:h-full",
      )}
    >
      {media && media.kind !== "video" ? (
        <MediaPoster
          key={`poster-${media.id}`}
          item={media}
          sizes={STUDIO_PREVIEW_SIZES}
          priority
          className="object-contain"
        />
      ) : null}
      {media?.kind === "video" ? (
        <MediaVideo
          key={`video-${media.id}`}
          item={media}
          autoPlay={!reduceMotion}
          showVolume={settings?.audio ?? studio.audio}
          durationLabel={durationLabel}
        />
      ) : null}
      {media?.kind === "audio" ? (
        <MediaAudio key={`audio-${media.id}`} item={media} durationLabel={durationLabel} />
      ) : null}
    </div>
  );
}

export function StudioPreviewStage({ studio }: StudioScopedProps) {
  const item = studio.activeRender?.output ?? studio.active;

  return <StudioPreviewMedia key={item?.id ?? "empty"} studio={studio} item={item} />;
}
