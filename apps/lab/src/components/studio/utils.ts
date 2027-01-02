import { billableSeconds } from "@aquile/contracts/workflows";
import { formatUSDRate, microsToUSD, MICROS_PER_USD } from "@/lib/billing/money";
import { MEDIA_CARD_COPY } from "@/lib/media/constants";
import { assetSource } from "@/lib/media/utils";
import type { MediaItem, MediaKind } from "@/lib/media/types";
import type { StudioTaskTab } from "./constants";
import type { StudioRender } from "./types";
import type { EngineAssetView, EngineGenerationView, GenerationInputRef } from "@/lib/generations/types";
import type { GenerationMode, GenerationTask, InputRole, InputSlot, ModelOption } from "@/lib/catalog/types";
import { DURATION_SPOKEN_UNIT, PRICE_UNIT_SUFFIX, STUDIO_TASKS, TASK_ROLES } from "./constants";
import { supportsModelTask } from "@/lib/catalog/options";
/** Only tasks an active model in this studio can run, in the studio's presentation order. */
export function availableTaskTabs(...args: Parameters<typeof availableWorkflows>) {
  return availableWorkflows(...args).filter(({ task }) =>
    [
      "text_to_video",
      "video_to_video",
      "character_swap",
      "text_to_image",
      "image_to_image",
      "upscale",
      "text_to_speech",
      "text_to_music",
    ].includes(task),
  );
}

export function availableWorkflows(
  mode: GenerationMode,
  models: readonly (Pick<ModelOption, "capabilities"> & { slug?: string })[],
): (StudioTaskTab & { enabled: true })[] {
  return STUDIO_TASKS[mode]
    .filter((tab) => models.some((model) => supportsModelTask(model, tab.task)))
    .map((tab) => ({ ...tab, enabled: true }));
}

export function inputSlotsForTask(model: ModelOption, task: GenerationTask): InputSlot[] {
  if (task === "text_to_image" && model.capabilities.tasks.includes("reference_image"))
    return model.capabilities.inputSlots
      .filter((slot) => slot.role === "reference_image")
      .map((slot) => ({ ...slot, min: 0 }));
  const edit = task === "video_to_video";
  const roles = edit && model.capabilities.videoEditReferences ? TASK_ROLES.character_swap : TASK_ROLES[task];

  return roles.flatMap((role) =>
    model.capabilities.inputSlots
      .filter((slot) => slot.role === role)
      .map((slot) => {
        // Roles for explicit tasks are required, apart from extra references for a custom edit.
        const min = edit && role === "reference_image" ? 0 : Math.max(slot.min, 1);
        return { ...slot, min };
      }),
  );
}

/** Prefer a reference over a required start frame for a video prompt with an image. */
export function taskForAttachment(model: ModelOption, mode: GenerationMode, kind: MediaKind) {
  if (mode === "video" && kind === "image") {
    return (["reference_image", "image_to_video"] as const).find(
      (task) => supportsModelTask(model, task) && inputSlotsForTask(model, task).some((slot) => slot.max > 0),
    );
  }
  return STUDIO_TASKS[mode].find(
    ({ task }) =>
      !["text_to_image", "character_swap", "lip_sync", "motion_control"].includes(task) &&
      supportsModelTask(model, task) &&
      inputSlotsForTask(model, task).some((slot) => slot.kind === kind && slot.max > 0),
  )?.task;
}

/** All image controls offered by Generate Video. References and frames are mutually exclusive. */
export function createVideoSlots(model: ModelOption, inputs: readonly GenerationInputRef[]): InputSlot[] {
  const supported = (task: GenerationTask) =>
    supportsModelTask(model, task) ? inputSlotsForTask(model, task).filter((slot) => slot.max > 0) : [];
  const refs = supported("reference_image");
  const first = supported("image_to_video");
  const pair = supported("first_last_frame");
  const frames = pair.length === 2 ? pair : first;
  const hasPair = frames.length === 2;
  const hasFirst = frames.length > 0 && inputs.some((input) => input.role === "first_frame");
  const hasLast = hasPair && inputs.some((input) => input.role === "last_frame");

  const hasReference = inputs.some((input) => input.role === "reference_image");
  const needsPair = hasLast || (hasFirst && !first.length);
  return [
    ...refs.map((slot) => (hasReference && slot.min > 1 ? slot : { ...slot, min: 0 })),
    ...(needsPair ? pair : frames.map((slot) => ({ ...slot, min: 0 }))),
  ];
}

export function resolveGenerationTask(tab: GenerationTask, inputs: readonly { role: string }[]): GenerationTask {
  if (tab === "text_to_image" && inputs.length) return "reference_image";
  if (tab !== "text_to_video") return tab;
  if (inputs.some((input) => input.role === "reference_image")) return "reference_image";
  if (inputs.some((input) => input.role === "last_frame")) return "first_last_frame";
  if (inputs.some((input) => input.role === "first_frame")) return "image_to_video";
  return tab;
}

export function formatDuration(seconds: number) {
  return `${seconds}s`;
}

/** A finished generation's signed asset as a media card for the output stage. */
export function outputItem(asset: EngineAssetView, prompt: string, modelName: string): MediaItem | null {
  if (!asset.url) return null;

  const aspect = asset.aspectRatio?.includes(":")
    ? asset.aspectRatio.replace(":", " / ")
    : asset.width && asset.height
      ? `${asset.width} / ${asset.height}`
      : "16 / 9";

  return {
    id: asset.id,
    title: `${asset.kind.charAt(0).toUpperCase()}${asset.kind.slice(1)} ${MEDIA_CARD_COPY.generation}`,
    prompt,
    kind: asset.kind,
    durationMs: asset.durationMs,
    category: "Cinematic",
    src: asset.url,
    poster: asset.kind === "image" ? asset.url : undefined,
    fallbackSrc: assetSource(asset.id),
    aspect,
    model: modelName,
    cost: 0,
    createdAt: new Date(asset.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    uploadedAt: asset.createdAt,
    origin: asset.origin,
  };
}

/** A completed engine generation as a take in the studio gallery. */
export function generationToRender(generation: EngineGenerationView, modelName: string): StudioRender {
  return {
    id: generation.id,
    generationId: generation.id,
    prompt: generation.prompt ?? "",
    modelId: generation.modelId,
    modelName,
    settings: generation.settings,
    inputs: generation.inputs.map((input) => ({ assetId: input.assetId, role: input.role as InputRole })),
    status: generation.status,
    price: microsToUSD(generation.priceMicros),
    createdAt: generation.createdAt,
    output: generation.output ? outputItem(generation.output, generation.prompt ?? "", modelName) : null,
    failureCode: generation.failureCode,
  };
}

/** Newest first, one entry per id; a later copy wins when it has output. */
export function mergeRenders(...groups: readonly (readonly StudioRender[])[]): StudioRender[] {
  const byId = new Map<string, StudioRender>();

  for (const group of groups) {
    for (const render of group) {
      if (render.status === "succeeded" && !render.output) continue;
      const current = byId.get(render.id);

      if (!current || render.output || (!current.output && current.status !== "failed")) byId.set(render.id, render);
    }
  }

  return [...byId.values()].toSorted((a, b) => {
    const newestFirst = Date.parse(b.createdAt) - Date.parse(a.createdAt);

    return newestFirst || b.id.localeCompare(a.id);
  });
}

export function formatDurationRange(options: readonly number[]) {
  const first = options[0];
  const last = options.at(-1);

  if (first === undefined || last === undefined) return "";

  return first === last ? formatDuration(first) : `${first}–${formatDuration(last)}`;
}

export function spokenDuration(seconds: number) {
  return `${seconds} ${DURATION_SPOKEN_UNIT}`;
}

export function durationIndex(options: readonly number[], seconds: number) {
  return Math.max(0, options.indexOf(seconds));
}

export function formatRate(model: ModelOption) {
  return `${formatUSDRate(model.unitPrice)}${PRICE_UNIT_SUFFIX[model.unit]}`;
}

/** The same quote the engine builds, computed from the catalog price for instant UI. */
export function quoteTotalFor(
  model: ModelOption,
  resolution: string,
  durationSeconds: number,
  audio: boolean,
  prompt = "",
): number {
  const durationlessAudio = model.capabilities.modes.includes("audio") && !model.capabilities.durationsSeconds.length;
  const units =
    model.unit === "per_character"
      ? Array.from(prompt.trim()).length
      : model.unit === "per_byte"
        ? new TextEncoder().encode(prompt.trim()).length
        : model.unit === "per_second" && !durationlessAudio
          ? billableSeconds(model.slug, Math.max(0, durationSeconds))
          : 1;
  const multiplier = (model.resolutionMultipliers[resolution] ?? 1) * (audio ? model.audioMultiplier : 1);
  const unitPriceMicros = Math.round(model.unitPrice * MICROS_PER_USD);
  const subtotalMicros = Math.round(unitPriceMicros * multiplier * units);
  const discountMicros = Math.round((subtotalMicros * model.discountPercent) / 100);

  return microsToUSD(subtotalMicros - discountMicros);
}

export function slots(count: number) {
  return Array.from({ length: count }, (_, index) => index);
}

const REFERENCE_NOUNS: Record<MediaKind, string> = { image: "Image", video: "Video", audio: "Audio" };

export function referenceLabel(kind: MediaKind, number: number) {
  return `@${REFERENCE_NOUNS[kind]} ${number}`;
}

/** Reused inputs may be outside the loaded library page. Keep a removable slot
 * and resolve the preview through the authenticated media route. */
function offPageReference(input: GenerationInputRef, index: number): MediaItem {
  const kind = input.role === "source_audio" ? "audio" : input.role === "source_video" ? "video" : "image";
  const src = assetSource(input.assetId);
  return {
    id: input.assetId,
    kind,
    title: `${REFERENCE_NOUNS[kind]} ${index}`,
    src,
    poster: kind === "image" ? src : undefined,
    prompt: "",
    model: "",
    createdAt: "",
    category: "Cinematic",
    aspect: "1 / 1",
    cost: 0,
  };
}

export type StudioReference = {
  asset: MediaItem;
  input: GenerationInputRef;
  kind: MediaKind;
  label: string;
  index: number;
};

/** Stable prompt handles for attached assets, numbered per media kind like Higgsfield. */
export function referenceEntries(
  inputs: readonly GenerationInputRef[],
  assets: readonly MediaItem[],
  presets: readonly MediaItem[] = [],
): StudioReference[] {
  const counts: Record<MediaKind, number> = { image: 0, video: 0, audio: 0 };
  const pool = presets.length > 0 ? [...assets, ...presets] : assets;

  return inputs.map((input, index) => {
    const asset = pool.find((item) => item.id === input.assetId) ?? offPageReference(input, index + 1);

    counts[asset.kind] += 1;

    return {
      asset,
      input,
      kind: asset.kind,
      label: referenceLabel(asset.kind, counts[asset.kind]),
      index: index + 1,
    };
  });
}

export function splitPromptReferences(prompt: string, referenceByLabel: Map<string, StudioReference>) {
  let offset = 0;

  return prompt.split(/(@(?:Image|Video|Audio) \d+)/g).map((part) => {
    const start = offset;
    offset += part.length;

    return { part, start, reference: referenceByLabel.get(part) };
  });
}

/** Best-effort match for a home-composer attachment name against the asset titles. */
export function attachmentAsset(assets: readonly MediaItem[], attachment: string): MediaItem | null {
  const name = attachment
    .trim()
    .toLowerCase()
    .replace(/\.[^.]+$/, "");
  if (!name) return null;

  return (
    assets.find(
      (asset) =>
        asset.title
          .trim()
          .toLowerCase()
          .replace(/\.[^.]+$/, "") === name,
    ) ?? null
  );
}

const ROLE_LABELS: Record<InputRole, string> = {
  first_frame: "First frame",
  last_frame: "Last frame",
  reference_image: "Reference images",
  source_audio: "Audio track",
  source_video: "Source video",
};

const ROLE_HINTS: Record<InputRole, string> = {
  first_frame: "Starting image",
  last_frame: "Ending image",
  reference_image: "Guide the look or subject",
  source_audio: "Speech to synchronize",
  source_video: "Clip to edit",
};

const TASK_ROLE_HINTS: Partial<Record<GenerationTask, Partial<Record<InputRole, string>>>> = {
  reference_image: { reference_image: "Guide the look, subject or style" },
  upscale: { reference_image: "Enhance detail and preserve framing" },
  image_to_image: { reference_image: "Guide the edit" },
  character_swap: { reference_image: "Use a clear character photo", source_video: "Scene and movement to keep" },
};

export function slotLabel(task: GenerationTask, role: InputRole): string {
  if (task === "motion_control") return role === "source_video" ? "Motion video" : "Character image";
  if (["image_to_image", "restyle", "replace_object", "change_background"].includes(task))
    return "Original image and references";
  if (task === "upscale") return "Image";
  if (task === "character_swap" && role === "reference_image") return "Your character";
  return ROLE_LABELS[role];
}

export function slotHint(task: GenerationTask, role: InputRole): string {
  return TASK_ROLE_HINTS[task]?.[role] ?? ROLE_HINTS[role];
}

const SLOT_NOUNS: Record<InputSlot["kind"], [string, string]> = {
  image: ["image", "images"],
  video: ["video", "videos"],
  audio: ["audio clip", "audio clips"],
};

export function slotLimit(slot: InputSlot): string {
  const [one, many] = SLOT_NOUNS[slot.kind];

  if (slot.min === slot.max) return `${slot.max} ${slot.max === 1 ? one : many}`;
  if (slot.min === 0) return `Up to ${slot.max} ${slot.max === 1 ? one : many}`;

  return `${slot.min}–${slot.max} ${many}`;
}

export function slotSummary(task: GenerationTask, slot: InputSlot): string {
  return `${slotLimit(slot)}. ${slotHint(task, slot.role)}`;
}
