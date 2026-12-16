import { formatUSDRate } from "@/components/pricing/utils";
import { MEDIA_CARD_COPY } from "@/components/media-card/constants";
import { assetSource } from "@/components/media-card/utils";
import type { MediaItem, MediaKind } from "@/components/media-card/types";
import type {
  EngineAssetView,
  EngineGenerationView,
  GenerationInputRef,
  GenerationMode,
  GenerationTask,
  InputRole,
  InputSlot,
  ModelOption,
  Offering,
  QuoteRequest,
  StudioRender,
} from "./types";
import {
  ASPECT_RATIOS,
  DURATION_SPOKEN_UNIT,
  MICROS_PER_USD,
  MODEL_BADGES,
  PRICE_UNIT_SUFFIX,
  QUOTE_KIND,
  TAB_SLOTS,
  TASK_ROLES,
} from "./constants";

export function aspectRatiosFor(model: ModelOption) {
  return ASPECT_RATIOS.filter((ratio) => model.capabilities.aspectRatios.includes(ratio.value));
}

export function durationsFor(model: ModelOption) {
  return model.capabilities.durationsSeconds;
}

export function resolutionsFor(model: ModelOption) {
  return model.capabilities.resolutions;
}

export function microsToUSD(micros: number) {
  return micros / MICROS_PER_USD;
}

export function toModelOption({ model, price }: Offering): ModelOption {
  const { tiers, resolutionMultipliers, audioMultiplier } = price.rules;

  return {
    id: model.id,
    slug: model.slug,
    displayName: model.name,
    summary: model.summary,
    vendor: model.vendor,
    capabilities: model.capabilities,
    badge: MODEL_BADGES[model.slug],
    unit: price.unit,
    unitPrice: microsToUSD(price.unitPriceMicros),
    priceVaries: Object.values(resolutionMultipliers).some((multiplier) => multiplier > 1) || audioMultiplier > 1,
    tiers: tiers.map((tier) => ({ minQuantity: tier.minQuantity, unitPrice: microsToUSD(tier.unitPriceMicros) })),
    resolutionMultipliers,
    audioMultiplier,
    discountPercent: price.rules.discountPercent,
    example: { units: price.example.units, total: microsToUSD(price.example.totalMicros) },
  };
}

export function modelsForMode(models: readonly ModelOption[], mode: GenerationMode) {
  return models.filter((model) => model.capabilities.modes.includes(mode));
}

export type ModelGroup = {
  key: string;
  name: string;
  models: ModelOption[];
};

/** Vendors in first-seen order; models without a vendor collect under one group. */
export function groupModelsByVendor(models: readonly ModelOption[], otherLabel = "Other"): ModelGroup[] {
  const groups = new Map<string, ModelGroup>();

  for (const model of models) {
    const key = model.vendor?.id ?? "other";
    const name = model.vendor?.name ?? otherLabel;
    const group = groups.get(key);

    if (group) group.models.push(model);
    else groups.set(key, { key, name, models: [model] });
  }

  return [...groups.values()];
}

/** The most capable models first: native audio, then breadth of resolutions, lengths and ratios. */
export function featuredModels(models: readonly ModelOption[], limit = 3) {
  return models.toSorted((a, b) => capabilityScore(b) - capabilityScore(a)).slice(0, limit);
}

function capabilityScore(model: ModelOption) {
  const caps = model.capabilities;

  return (
    (caps.audio ? 4 : 0) +
    caps.resolutions.length * 2 +
    caps.durationsSeconds.length +
    caps.aspectRatios.length +
    (caps.tasks?.length ?? 0)
  );
}

/** Matches the model, vendor, summary and the capabilities a customer may search for. */
export function filterModels(models: readonly ModelOption[], query: string) {
  const needle = query.trim().toLowerCase();

  if (!needle) return [...models];

  return models.filter((model) =>
    [
      model.displayName,
      model.slug,
      model.summary,
      model.vendor?.name ?? "",
      ...model.capabilities.modes,
      ...model.capabilities.inputs,
      ...model.capabilities.resolutions,
      ...(model.capabilities.tasks ?? []),
    ]
      .join(" ")
      .toLowerCase()
      .includes(needle),
  );
}

/** Synced tasks win; before a sync, infer from mode and which input kinds the model accepts. */
export function supportsModelTask(model: ModelOption, task: GenerationTask) {
  const tasks = model.capabilities.tasks;
  const inputs = model.capabilities.inputs;

  if (tasks && tasks.length > 0) return tasks.includes(task);

  switch (task) {
    case "text_to_video":
      return model.capabilities.modes.includes("video");
    case "text_to_image":
      return model.capabilities.modes.includes("image");
    case "text_to_audio":
      return model.capabilities.modes.includes("audio");
    case "video_to_video":
    case "motion_control":
      return model.capabilities.modes.includes("video") && inputs.includes("video");
    case "video_to_audio":
      return model.capabilities.modes.includes("audio") && inputs.includes("video");
    case "audio_to_audio":
      return model.capabilities.modes.includes("audio") && inputs.includes("audio");
    case "image_to_audio":
      return model.capabilities.modes.includes("audio") && inputs.includes("image");
    default:
      return inputs.includes("image") || inputs.includes("audio");
  }
}

/** The slots a task reads, in the order the engine expects them. */
export function inputSlotsForTask(model: ModelOption, task: GenerationTask): InputSlot[] {
  const roles = TASK_ROLES[task];
  const declared = (model.capabilities.inputSlots ?? []).filter((slot) => roles.includes(slot.role));

  if (declared.length > 0) return declared;

  return TAB_SLOTS[task] ?? [];
}

/** Create Video becomes reference-to-video once images are attached. */
export function resolveGenerationTask(tab: GenerationTask, inputs: readonly { role: string }[]): GenerationTask {
  if (tab === "text_to_video" && inputs.some((input) => input.role === "reference_image")) return "reference_image";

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
      const current = byId.get(render.id);

      if (!current || render.output || !current.output) byId.set(render.id, render);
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
export function quoteTotalFor(model: ModelOption, resolution: string, durationSeconds: number, audio: boolean): number {
  const units = model.unit === "per_second" ? Math.max(0, durationSeconds) : 1;
  const multiplier = (model.resolutionMultipliers[resolution] ?? 1) * (audio ? model.audioMultiplier : 1);
  const unitPriceMicros = Math.round(model.unitPrice * MICROS_PER_USD);
  const subtotalMicros = Math.round(unitPriceMicros * multiplier * units);
  const discountMicros = Math.round((subtotalMicros * model.discountPercent) / 100);

  return (subtotalMicros - discountMicros) / MICROS_PER_USD;
}

export function quoteQuery(request: QuoteRequest) {
  const params = new URLSearchParams({
    kind: QUOTE_KIND,
    modelId: request.modelId,
    mode: request.mode,
    resolution: request.resolution,
    aspectRatio: request.aspectRatio,
    audio: String(request.audio),
  });

  if (request.durationSeconds !== null) params.set("durationSeconds", String(request.durationSeconds));

  return params.toString();
}

export function slots(count: number) {
  return Array.from({ length: count }, (_, index) => index);
}

const REFERENCE_NOUNS: Record<MediaKind, string> = { image: "Image", video: "Video", audio: "Audio" };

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

  return inputs.flatMap((input, index) => {
    const asset = pool.find((item) => item.id === input.assetId);
    if (!asset) return [];

    counts[asset.kind] += 1;

    return [
      {
        asset,
        input,
        kind: asset.kind,
        label: `@${REFERENCE_NOUNS[asset.kind]} ${counts[asset.kind]}`,
        index: index + 1,
      },
    ];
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
  source_video: "Source video",
  reference_video: "Reference video",
  reference_audio: "Audio",
};

const ROLE_HINTS: Record<InputRole, string> = {
  first_frame: "The frame the shot opens on.",
  last_frame: "The frame the shot ends on.",
  reference_image: "Optional — guide the look or subject.",
  source_video: "The clip to edit.",
  reference_video: "A clip that carries the motion.",
  reference_audio: "Optional — guide the soundtrack.",
};

export function slotLabel(task: GenerationTask, role: InputRole): string {
  if (task === "motion_control" && role === "reference_video") return "Motion video";
  if (task === "motion_control" && role === "reference_image") return "Character image";
  if (task === "motion_control" && role === "source_video") return "Motion video";

  return ROLE_LABELS[role];
}

export function slotHint(task: GenerationTask, role: InputRole): string {
  if (task === "motion_control" && role === "reference_video") return "A 3–30s clip of one person.";
  if (task === "motion_control" && role === "reference_image") return "A photo that shows the face and body.";

  return ROLE_HINTS[role];
}
