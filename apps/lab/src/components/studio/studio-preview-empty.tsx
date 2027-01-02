"use client";

import { VideoPlayer } from "@/components/video-player";
import {
  WaveformIcon as AudioLines,
  FilmSlateIcon as Clapperboard,
  ImageIcon,
  MicrophoneIcon as Microphone,
  MusicNoteIcon as MusicNote,
  ScissorsIcon as Scissors,
  SparkleIcon as Sparkles,
  MagicWandIcon as Wand2,
} from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { AUDIO_GUIDE, GUIDE_CLIPS, TASK_GUIDES } from "./guides/guide-constants";
import { CreateVideoGuide } from "./guides/create-video-guide";
import { StudioImageGuide } from "./guides/studio-image-guide";
import type { GenerationTask, GenerationMode } from "@/lib/catalog/types";

const TASK_ICONS: Record<GenerationTask, typeof Sparkles> = {
  text_to_video: Clapperboard,
  reference_image: Sparkles,
  image_to_video: ImageIcon,
  first_last_frame: ImageIcon,
  video_to_video: Scissors,
  extend_video: Clapperboard,
  motion_control: Clapperboard,
  lip_sync: AudioLines,
  video_to_audio: AudioLines,
  instrumental: MusicNote,
  change_background: ImageIcon,
  restyle: ImageIcon,
  replace_object: ImageIcon,
  character_swap: Wand2,
  text_to_image: ImageIcon,
  image_to_image: Wand2,
  upscale: Wand2,
  text_to_audio: AudioLines,
  text_to_speech: Microphone,
  text_to_music: MusicNote,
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
  const title = taskLabel ?? (mode === "audio" ? "Text to Speech" : "Start creating");
  const Icon = task ? TASK_ICONS[task] : AudioLines;

  if (
    task === "text_to_video" ||
    task === "image_to_video" ||
    task === "first_last_frame" ||
    task === "reference_image"
  )
    return <CreateVideoGuide title={title} />;

  if (task === "text_to_image" || task === "image_to_image" || task === "upscale")
    return <StudioImageGuide key={task} title={title} task={task} />;

  const guide = task ? TASK_GUIDES[task] : AUDIO_GUIDE;
  const showIcon = mode === "audio";

  return (
    <div className="relative overflow-hidden flex flex-1 flex-col justify-center rounded-lg bg-surface px-3 py-4 text-center sm:px-6 sm:py-6">
      {showIcon ? (
        <div className="relative mx-auto grid size-12 place-items-center rounded-lg bg-surface-hover text-foreground/90">
          <Icon weight="bold" className="size-5" strokeWidth={1.6} />
        </div>
      ) : null}
      <h2 className={cn("relative section-title", showIcon && "mt-3")}>{title}</h2>
      <p className="relative mx-auto mt-1.5 max-w-md description-text">{guide.body}</p>
      <div className="relative mx-auto mt-4 sm:mt-6 grid w-full max-w-3xl sm:grid-cols-3 gap-2 sm:gap-3">
        {guide.steps.map((step, index) => {
          const clip = GUIDE_CLIPS[step.clip];

          return (
            <div
              key={step.title}
              className="flex items-center overflow-hidden rounded-lg bg-surface-inset text-left sm:block"
            >
              <div className="relative aspect-[4/3] w-1/3 shrink-0 sm:w-full overflow-hidden bg-background/30">
                <VideoPlayer src={clip.src} poster={clip.poster} className="absolute inset-0 size-full object-cover" />
              </div>
              <div className="p-2.5">
                <span className="grid size-4.5 place-items-center rounded-md bg-surface-hover tabular-nums supporting-label">
                  {index + 1}
                </span>
                <p className="mt-2 reading-label">{step.title}</p>
                <p className="mt-1 detail-text">{step.detail}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
