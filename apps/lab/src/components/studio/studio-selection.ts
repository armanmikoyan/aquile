import { durationsFor, supportsModelTask } from "@/lib/catalog/options";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";
import { STUDIO_TASKS } from "./constants";

export function resolveStudioSelection(mode: GenerationMode, models: readonly ModelOption[], query: URLSearchParams) {
  const requested = models.find((model) => model.slug === query.get("model"));
  const tabs = STUDIO_TASKS[mode];
  const requestedTask =
    mode === "image" && query.get("task") === "reference_image" ? "image_to_image" : query.get("task");
  const task =
    tabs.find((tab) => tab.task === requestedTask && models.some((m) => supportsModelTask(m, tab.task)))?.task ??
    (requested && tabs.find((tab) => supportsModelTask(requested, tab.task))?.task) ??
    tabs.find((tab) => models.some((m) => supportsModelTask(m, tab.task)))?.task;
  const model = task
    ? requested && supportsModelTask(requested, task)
      ? requested
      : models.find((m) => supportsModelTask(m, task))
    : requested;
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
    prompt: query.get("prompt") ?? "",
  };
}
