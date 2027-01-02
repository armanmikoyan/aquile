import { durationsFor, supportsModelTask } from "@/lib/catalog/options";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";
import { STUDIO_TASKS } from "./constants";

/** Older links and generation history can still carry the engine task. */
export function studioTaskFor<T extends string | null>(mode: GenerationMode, task: T) {
  if (mode === "image" && task === "reference_image") return "image_to_image" as const;
  if (mode === "video" && (task === "reference_image" || task === "image_to_video" || task === "first_last_frame"))
    return "text_to_video" as const;
  return task;
}

export function resolveStudioSelection(mode: GenerationMode, models: readonly ModelOption[], query: URLSearchParams) {
  const requested = models.find((model) => model.slug === query.get("model"));
  const tabs = STUDIO_TASKS[mode];
  const original = query.get("task");
  const requestedTask =
    original === "video_to_video" &&
    requested?.capabilities.tasks.includes("extend_video") &&
    !supportsModelTask(requested, "video_to_video")
      ? "extend_video"
      : studioTaskFor(mode, original);
  const task =
    tabs.find((tab) => tab.task === requestedTask && models.some((m) => supportsModelTask(m, tab.task)))?.task ??
    (requested && tabs.find((tab) => supportsModelTask(requested, tab.task))?.task) ??
    tabs.find((tab) => models.some((m) => supportsModelTask(m, tab.task)))?.task;
  const compatible = task ? models.filter((model) => supportsModelTask(model, task)) : models;
  const preferred =
    mode === "video" && original !== requestedTask
      ? compatible.filter((model) => model.capabilities.tasks.some((name) => name === original))
      : [];
  const candidates = preferred.length ? preferred : compatible;
  const model = !task || (requested && candidates.includes(requested)) ? requested : candidates[0];
  if (!model) return null;
  const resolution = query.get("resolution");
  const durations = durationsFor(model, task);
  return {
    task: task ?? null,
    modelId: model.id,
    slug: model.slug,
    resolution: resolution && model.capabilities.resolutions.includes(resolution) ? resolution : null,
    duration: durations.includes(5) ? 5 : (durations[0] ?? 5),
    audio: Boolean(model.capabilities.audio),
    prompt: task === "character_swap" ? "" : (query.get("prompt") ?? ""),
  };
}
