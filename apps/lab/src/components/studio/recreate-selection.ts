import { durationsFor } from "@/lib/catalog/options";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";
import type { EngineGenerationView, GenerationInputRef } from "@/lib/generations/types";
import type { EngineAsset } from "@/lib/media/types";
import { aspectLabel } from "@/lib/site/utils";
import { resolveStudioSelection } from "./studio-selection";
import { inputSlotsForTask, referenceLabel, resolveGenerationTask } from "./utils";

type Source = Pick<EngineGenerationView, "prompt" | "modelId" | "settings" | "inputs"> &
  Partial<Pick<EngineGenerationView, "output">>;
type Attachment = Pick<EngineAsset, "id" | "kind" | "aspectRatio" | "width" | "height" | "durationMs">;

function sourceResolution(asset: Attachment) {
  if (!asset.width || !asset.height) return;
  if (asset.kind === "video") return `${Math.min(asset.width, asset.height)}p`;
  if (asset.kind === "image") return `${Math.round(Math.max(asset.width, asset.height) / 1024)}K`;
}

export function supportsScene(model: ModelOption, mode: GenerationMode) {
  const task = mode === "video" ? "character_swap" : "image_to_image";
  if (mode === "audio" || !model.capabilities.tasks.includes(task)) return false;
  const slots = inputSlotsForTask(model, task);
  return (
    (mode === "image" || slots.some((slot) => slot.role === "source_video")) &&
    slots.some((slot) => slot.role === "reference_image" && slot.max >= (mode === "video" ? 1 : 2))
  );
}

export function scenePrompt(mode: GenerationMode) {
  const scene = referenceLabel(mode, 1);
  const character = referenceLabel("image", mode === "video" ? 1 : 2);
  const details = mode === "video" ? "action, timing, camera movement" : "pose, framing";
  return `Replace the main subject in ${scene} with the character from ${character}. Preserve the original ${details}, lighting and background. Keep the character’s face and clothing consistent.`;
}

/** Only verified media IDs enter the draft. Never copy signed URLs, consent or a previous quote. */
export function recreateSelection(
  mode: GenerationMode,
  models: readonly ModelOption[],
  query: URLSearchParams,
  source?: Source,
  attachment?: Attachment,
  opening?: Attachment,
) {
  const generation = source?.settings?.mode === mode ? source : undefined;
  const settings = generation?.output?.url && mode !== "audio" ? undefined : generation?.settings;
  const example = query.get("recreate") === "example";
  const name = example ? query.get("model") : null;
  const original = models.find((m) =>
    generation ? m.id === generation.modelId : m.slug === name || m.displayName === name,
  );
  const firstFrame = example && mode === "video" && opening?.kind === "image" ? opening : undefined;
  const output = generation?.output;
  const asset = firstFrame
    ? undefined
    : attachment?.kind === mode
      ? attachment
      : output?.url && output.kind === mode && mode !== "audio"
        ? output
        : undefined;
  const ratio = settings?.aspectRatio ?? asset?.aspectRatio ?? (example ? query.get("aspect") : null);
  const aspectRequest = ratio ? aspectLabel(ratio) : null;
  const seconds =
    settings?.durationSeconds ??
    (mode === "video" && asset?.durationMs
      ? Math.round(asset.durationMs / 1000)
      : example
        ? Number(query.get("duration"))
        : 0);

  const sceneId = asset && mode !== "audio" ? asset.id : undefined;
  const editTask = mode === "video" ? "character_swap" : "image_to_image";
  const editors = sceneId ? models.filter((model) => supportsScene(model, mode)) : [];
  if (example && mode === "image" && original && editors.includes(original)) {
    editors.splice(editors.indexOf(original), 1);
    editors.unshift(original);
  }
  if (sceneId && !editors.length) return null;
  const acceptsFrame = (m: ModelOption) =>
    m.capabilities.tasks.includes("image_to_video") &&
    inputSlotsForTask(m, "image_to_video").some((slot) => slot.role === "first_frame" && slot.max > 0);
  const animator = firstFrame && (original && acceptsFrame(original) ? original : models.find(acceptsFrame));
  if (firstFrame && !animator) return null;
  const requested =
    animator ??
    (sceneId
      ? (editors.find(
          (model) =>
            (!seconds || durationsFor(model, editTask).includes(seconds)) &&
            (!aspectRequest || model.capabilities.aspectRatios.includes(aspectRequest)),
        ) ?? editors[0])
      : original);
  const task = firstFrame
    ? "image_to_video"
    : sceneId
      ? editTask
      : settings?.task && generation
        ? resolveGenerationTask(settings.task, generation.inputs)
        : undefined;
  const resolution = settings?.resolution ?? (asset ? sourceResolution(asset) : undefined);
  const params = new URLSearchParams();
  if (requested) params.set("model", requested.slug);
  if (task) params.set("task", task);
  if (resolution) params.set("resolution", resolution);
  const base = resolveStudioSelection(mode, models, params);
  if (!base) return null;
  const model = models.find((m) => m.id === base.modelId)!;
  const caps = model.capabilities;
  const chosenResolution =
    base.resolution ??
    caps.resolutions.find((value) => value.toLowerCase() === resolution?.toLowerCase()) ??
    caps.resolutions[0] ??
    "Original";
  const ratios = caps.aspectRatiosByResolution?.[chosenResolution] ?? caps.aspectRatios;
  const aspect = aspectRequest && ratios.includes(aspectRequest) ? aspectRequest : (ratios[0] ?? "1:1");
  const engineTask = task && caps.tasks.includes(task) ? task : base.task;
  const durations = durationsFor(model, engineTask);
  const duration =
    seconds && durations.includes(seconds)
      ? seconds
      : durations.includes(base.duration)
        ? base.duration
        : (durations[0] ?? base.duration);
  const slots = engineTask ? inputSlotsForTask(model, engineTask) : [];
  const inputs: GenerationInputRef[] = [];
  let prompt = generation?.prompt ?? (example ? (query.get("prompt") ?? "") : "");
  if (firstFrame) {
    if (model.id !== animator?.id) return null;
    inputs.push({ assetId: firstFrame.id, role: "first_frame" });
  }
  if (asset) {
    const slot = slots.find((s) => s.kind === mode && s.max > 0);
    if (slot) {
      inputs.push({ assetId: asset.id, role: slot.role });
      const label = referenceLabel(mode, 1);
      if (sceneId) prompt = scenePrompt(mode);
      else if (!prompt.includes(label)) prompt = `${label} ${prompt}`.trimEnd();
    }
  }
  for (const input of sceneId ? [] : (generation?.inputs ?? [])) {
    const slot = slots.find((s) => s.role === input.role && s.kind === input.kind);
    if (!slot || !input.url || inputs.filter((i) => i.role === slot.role).length >= slot.max) continue;
    inputs.push({ assetId: input.assetId, role: slot.role });
  }
  const audio = settings ? caps.audio && settings.audio : base.audio;
  const missingSource = !firstFrame && !generation && !asset && (!example || query.has("source"));
  const missingInputs = inputs.length !== (asset || firstFrame ? 1 : (generation?.inputs.length ?? 0));
  const changed =
    (firstFrame && name && original?.id !== base.modelId) ||
    (!sceneId && generation && original?.id !== base.modelId) ||
    (task && task !== engineTask) ||
    (settings?.resolution && settings.resolution.toLowerCase() !== chosenResolution.toLowerCase()) ||
    (aspectRequest && ratios.length && aspectRequest !== aspect) ||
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
    sceneId,
    key: query.toString(),
    resolution: chosenResolution,
    aspect,
    duration,
    audio,
    inputs,
    warning,
    prompt,
  };
}
