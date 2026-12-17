"use client";

import { useReducedMotion } from "motion/react";
import {
  WaveformIcon as AudioLines,
  FilmSlateIcon as Clapperboard,
  ImageIcon,
  MicrophoneIcon as Microphone,
  MusicNoteIcon as MusicNote,
  PencilSimpleIcon as PencilSimple,
  ArrowsOutIcon as ArrowsOut,
  CornersOutIcon as Maximize2,
  ScissorsIcon as Scissors,
  SlidersHorizontalIcon as SlidersHorizontal,
  SparkleIcon as Sparkles,
  UserCircleIcon as UserRound,
  MagicWandIcon as Wand2,
} from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { AUDIO_GUIDE, GUIDE_CLIPS, TASK_GUIDES } from "./constants";
import type { GenerationTask, GenerationMode } from "./types";

const TASK_ICONS: Record<GenerationTask, typeof Sparkles> = {
  text_to_video: Clapperboard,
  reference_image: Sparkles,
  image_to_video: ImageIcon,
  first_last_frame: ImageIcon,
  video_to_video: Scissors,
  motion_control: UserRound,
  audio_to_video: AudioLines,
  text_to_image: ImageIcon,
  image_to_image: Wand2,
  inpaint: PencilSimple,
  upscale: Maximize2,
  remove_background: Scissors,
  vectorize: ArrowsOut,
  text_to_audio: AudioLines,
  text_to_speech: Microphone,
  text_to_music: MusicNote,
  voice_change: SlidersHorizontal,
  image_to_audio: AudioLines,
  audio_to_audio: AudioLines,
  video_to_audio: AudioLines,
};

export function StudioPreviewEmpty({
  mode,
  task,
  taskLabel,
}: {
  mode: GenerationMode;
  task: GenerationTask | null;
  taskLabel?: string;
}) {
  const guide = task ? TASK_GUIDES[task] : AUDIO_GUIDE;
  const title = taskLabel ?? (mode === "audio" ? "Text to Speech" : "Start creating");
  const Icon = task ? TASK_ICONS[task] : AudioLines;
  const reduceMotion = useReducedMotion();
  const showIcon = mode === "audio";

  return (
    <div className="relative overflow-hidden rounded-lg bg-surface px-5 py-8 text-center sm:px-9 sm:py-10">
      {showIcon ? (
        <div className="relative mx-auto grid size-12 place-items-center rounded-lg bg-surface-hover text-foreground/90">
          <Icon weight="bold" className="size-5" strokeWidth={1.6} />
        </div>
      ) : null}
      <p className={cn("relative text-base font-medium tracking-[-0.01em]", showIcon && "mt-3")}>{title}</p>
      <p className="relative mx-auto mt-1 max-w-md text-[0.8125rem] leading-relaxed text-muted-foreground">
        {guide.body}
      </p>
      <div className="relative mx-auto mt-6 grid w-full max-w-4xl grid-cols-3 gap-2 sm:gap-3.5">
        {guide.steps.map((step, index) => {
          const clip = GUIDE_CLIPS[step.clip];

          return (
            <div key={step.title} className="overflow-hidden rounded-lg bg-surface-inset text-left">
              <div className="relative aspect-[4/3] overflow-hidden bg-background/30">
                <video
                  src={clip.src}
                  poster={clip.poster}
                  autoPlay={!reduceMotion}
                  loop={!reduceMotion}
                  muted
                  playsInline
                  preload="metadata"
                  aria-hidden
                  tabIndex={-1}
                  className="absolute inset-0 size-full object-cover"
                />
              </div>
              <div className="p-2.5">
                <span className="grid size-4.5 place-items-center rounded-md bg-surface-hover font-mono text-[0.625rem] text-muted-foreground">
                  {index + 1}
                </span>
                <p className="mt-2 text-xs font-medium leading-tight text-foreground/90">{step.title}</p>
                <p className="mt-1 text-[0.6875rem] leading-snug text-muted-foreground">{step.detail}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
