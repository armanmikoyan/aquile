import type { GenerationMode, GenerationTask } from "@/lib/catalog/types";
import { DEFAULT_TASK, STUDIO_TASKS, WORKFLOW_PARENT } from "./constants";

const slugs: Partial<Record<GenerationTask, string>> = {
  text_to_image: "generate",
  image_to_image: "edit",
  upscale: "upscale",
  change_background: "change-background",
  restyle: "restyle",
  replace_object: "replace-object",
  text_to_video: "generate",
  motion_control: "motion-control",
  video_to_video: "edit",
  character_swap: "character-swap",
  lip_sync: "lip-sync",
  extend_video: "extend",
  text_to_speech: "speech",
  text_to_music: "music",
  instrumental: "instrumental",
  text_to_audio: "sound-effects",
  video_to_audio: "from-video",
};

export function studioPath(mode: GenerationMode, task?: GenerationTask | null, options?: URLSearchParams) {
  const selected = task ?? DEFAULT_TASK[mode];
  const parent = selected && WORKFLOW_PARENT[selected];
  const feature = selected && slugs[parent ?? selected];
  const params = new URLSearchParams();
  if (parent && selected) params.set("preset", slugs[selected]!);
  options?.forEach((value, key) => params.append(key, value));
  return `/studio/${mode}${feature ? `/${feature}` : ""}${params.size ? `?${params}` : ""}`;
}

export function taskFromPath(mode: GenerationMode, pathname: string, preset?: string | null) {
  const path = pathname.replace(/\/$/, "");
  const primary = STUDIO_TASKS[mode].find(
    ({ task }) => !WORKFLOW_PARENT[task] && studioPath(mode, task) === path,
  )?.task;
  if (!primary || !preset) return primary;
  return (
    STUDIO_TASKS[mode].find(({ task }) => WORKFLOW_PARENT[task] === primary && slugs[task] === preset)?.task ?? primary
  );
}
