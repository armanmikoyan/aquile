import { durationsFor } from "@/lib/catalog/options";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";
import type { EngineGenerationView, GenerationInputRef } from "@/lib/generations/types";
import { resolveStudioSelection } from "./studio-selection";
import { inputSlotsForTask, taskForAttachment } from "./utils";

type Source = Pick<EngineGenerationView, "prompt" | "modelId" | "settings" | "inputs">;

/** Only IDs and supported settings cross into the draft. Never reuse signed URLs, consent or a previous quote. */
export function recreateSelection(
  mode: GenerationMode,
  models: readonly ModelOption[],
  query: URLSearchParams,
  source?: Source,
  uploadId?: string,
) {
  const generation = source?.settings?.mode === mode ? source : undefined;
  const settings = generation?.settings;
  const example = query.get("recreate") === "example";
  const name = example ? query.get("model") : null;
  const original = uploadId
    ? models.find((m) => taskForAttachment(m, mode, mode))
    : models.find((m) => (generation ? m.id === generation.modelId : m.slug === name || m.displayName === name));
  const params = new URLSearchParams();
  if (original) params.set("model", original.slug);
  const task = uploadId && original ? taskForAttachment(original, mode, mode) : settings?.task;
  if (task) params.set("task", task);
  const resolution = settings?.resolution;
  if (resolution) params.set("resolution", resolution);
  const base = resolveStudioSelection(mode, models, params);
  if (!base) return null;
  const model = models.find((m) => m.id === base.modelId)!;
  const caps = model.capabilities;
  const chosenResolution = base.resolution ?? caps.resolutions[0] ?? "Original";
  const ratios = caps.aspectRatiosByResolution?.[chosenResolution] ?? caps.aspectRatios;
  const ratio = settings?.aspectRatio ?? (example ? query.get("aspect") : null);
  const aspect = ratio && ratios.includes(ratio) ? ratio : (ratios[0] ?? "1:1");
  const seconds = settings?.durationSeconds ?? (example ? Number(query.get("duration")) : 0);
  const duration = seconds && durationsFor(model, base.task).includes(seconds) ? seconds : base.duration;
  const slots = base.task ? inputSlotsForTask(model, base.task) : [];
  const inputs: GenerationInputRef[] = [];
  if (uploadId) {
    const slot = slots.find((s) => s.kind === mode && s.max > 0);
    if (slot) inputs.push({ assetId: uploadId, role: slot.role });
  }
  for (const input of generation?.inputs ?? []) {
    const slot = slots.find((s) => s.role === input.role && s.kind === input.kind);
    if (!slot || !input.url || inputs.filter((i) => i.role === slot.role).length >= slot.max) continue;
    inputs.push({ assetId: input.assetId, role: slot.role });
  }
  const audio = settings ? caps.audio && settings.audio : base.audio;
  const missingSource = !example && !generation && !uploadId;
  const missingInputs = inputs.length !== (uploadId ? 1 : (generation?.inputs.length ?? 0));
  const changed =
    !original ||
    original.id !== base.modelId ||
    (task && task !== base.task) ||
    (resolution && resolution !== chosenResolution) ||
    (ratio && ratio !== aspect) ||
    (seconds && seconds !== duration) ||
    (settings && audio !== settings.audio);
  const warning = missingSource
    ? "This asset is unavailable. Its settings could not be restored."
    : missingInputs
      ? "Some references are unavailable. Review your inputs before generating."
      : changed
        ? "Some original settings are unavailable. Review the model and options before generating."
        : null;
  return {
    ...base,
    key: query.toString(),
    resolution: chosenResolution,
    aspect,
    duration,
    audio,
    inputs,
    warning,
    prompt: generation?.prompt ?? (example ? (query.get("prompt") ?? "") : ""),
  };
}
