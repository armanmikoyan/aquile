import { isRecord } from "@/shared/utils";
import {
  MICROS_PER_USD,
  RUNWARE_AUDIO_CAPABILITY,
  RUNWARE_COST_UNITS,
  RUNWARE_INPUT_KINDS,
  RUNWARE_LIVE_STATUS,
  RUNWARE_MODES,
  RUNWARE_PRESET_TITLE,
  RUNWARE_TASKS,
} from "./constants";
import type {
  RunwareCapabilities,
  RunwareCost,
  RunwareInputSlot,
  RunwareModelSchema,
  RunwareModelUpdate,
  RunwareProperty,
  RunwareSizePreset,
  RunwareVendor,
} from "./types";

function unique<T>(values: readonly T[]): T[] {
  return [...new Set(values)];
}

export function sizePresets(node: unknown): RunwareSizePreset[] {
  if (Array.isArray(node)) return node.flatMap(sizePresets);
  if (!isRecord(node)) return [];

  const match = typeof node.title === "string" ? RUNWARE_PRESET_TITLE.exec(node.title) : null;
  const own = match?.[1] && match[2] ? [{ resolution: match[1], aspectRatio: match[2] }] : [];

  return [...own, ...Object.values(node).flatMap(sizePresets)];
}

export function durationOptions(property: RunwareProperty | undefined): number[] {
  if (!property) return [];

  const listed = property.enum?.filter((value): value is number => Number.isInteger(value));

  if (listed?.length) return listed;

  const { minimum, maximum } = property;

  if (Number.isInteger(minimum) && Number.isInteger(maximum) && minimum !== undefined && maximum !== undefined) {
    return Array.from({ length: Math.max(0, maximum - minimum + 1) }, (_, index) => minimum + index);
  }

  for (const option of property.oneOf ?? []) {
    const values = durationOptions(option);

    if (values.length > 0) return values;
  }

  return [];
}

export function inputKinds(names: readonly string[]): string[] {
  return RUNWARE_INPUT_KINDS.filter(([, pattern]) => names.some((name) => pattern.test(name))).map(([kind]) => kind);
}

function slotMax(property: RunwareProperty, fallback = 1): number {
  return Number.isInteger(property.maxItems) && (property.maxItems as number) > 0
    ? (property.maxItems as number)
    : fallback;
}

/**
 * Turn a model's `inputs` schema into the files the studio asks for: `frameImages`
 * (one image, or first and last), reference images/videos, and reference audio.
 */
export function inputSlots(properties: Record<string, RunwareProperty>): RunwareInputSlot[] {
  const slots: RunwareInputSlot[] = [];
  const frames = properties.frameImages;

  if (frames) {
    slots.push({ role: "first_frame", kind: "image", min: 1, max: 1 });
    if (slotMax(frames) >= 2) slots.push({ role: "last_frame", kind: "image", min: 0, max: 1 });
  }

  if (properties.referenceImages) {
    slots.push({ role: "reference_image", kind: "image", min: 1, max: slotMax(properties.referenceImages) });
  }

  if (properties.video) {
    slots.push({ role: "source_video", kind: "video", min: 1, max: 1 });
  }

  if (properties.referenceVideos) {
    slots.push({ role: "reference_video", kind: "video", min: 1, max: slotMax(properties.referenceVideos) });
  }

  if (properties.referenceAudios) {
    slots.push({ role: "reference_audio", kind: "audio", min: 1, max: slotMax(properties.referenceAudios) });
  } else if (properties.audio) {
    slots.push({ role: "reference_audio", kind: "audio", min: 1, max: 1 });
  }

  return slots;
}

/** Provider task tags plus the variants implied by the available slots. */
export function taskVariants(
  tags: readonly string[],
  modes: readonly string[],
  slots: readonly RunwareInputSlot[],
): string[] {
  const found = new Set<string>();

  for (const tag of tags) {
    const task = RUNWARE_TASKS[tag];

    if (task) found.add(task);
  }

  const roles = new Set(slots.map((slot) => slot.role));
  const hasVideo = modes.includes("video");
  const hasImage = modes.includes("image");
  const hasAudio = modes.includes("audio");

  if (hasVideo && roles.has("first_frame") && roles.has("last_frame")) found.add("first_last_frame");
  if ((hasVideo || hasImage) && roles.has("reference_image")) found.add("reference_image");
  if (hasVideo && roles.has("source_video")) found.add("video_to_video");
  if (hasVideo && roles.has("reference_video")) found.add("motion_control");
  if (hasVideo && roles.has("reference_audio")) found.add("audio_to_video");
  if (hasAudio && roles.has("reference_audio")) found.add("audio_to_audio");

  if (found.size === 0) {
    if (hasVideo) found.add("text_to_video");
    if (hasImage) found.add("text_to_image");
    if (hasAudio) found.add("text_to_audio");
  }

  return [...found];
}

export function toCapabilities(schema: RunwareModelSchema): RunwareCapabilities {
  const task = schema.components.schemas.RequestBody.items;
  const properties = task.properties ?? {};
  const presets = sizePresets(task.allOf ?? []);
  const tags = schema.info["x-capabilities"];
  const resolutionEnum = properties.resolution?.enum?.filter((value): value is string => typeof value === "string");
  const outputFormats = properties.outputFormat?.enum?.filter((value): value is string => typeof value === "string");
  const modes = unique(tags.flatMap((tag): string[] => (RUNWARE_MODES[tag] ? [RUNWARE_MODES[tag]] : [])));
  const slots = inputSlots(properties.inputs?.properties ?? {});
  const presetsResolution = unique(presets.map((preset) => preset.resolution));
  const presetsAspect = unique(presets.map((preset) => preset.aspectRatio));
  const isAudio = modes.includes("audio");

  return {
    modes,
    inputs: inputKinds(Object.keys(properties.inputs?.properties ?? {})),
    resolutions: resolutionEnum?.length
      ? resolutionEnum
      : isAudio && outputFormats?.length
        ? outputFormats
        : presetsResolution,
    durationsSeconds: durationOptions(properties.duration),
    aspectRatios: presetsAspect.length > 0 ? presetsAspect : isAudio ? ["1:1"] : [],
    audio: tags.includes(RUNWARE_AUDIO_CAPABILITY),
    tasks: taskVariants(tags, modes, slots),
    inputSlots: slots,
  };
}

/**
 * The highest output rate, so a margin set against it holds at every resolution
 * and option. Input surcharges, such as per reference image, are left out.
 */
export function toCost(schema: RunwareModelSchema): RunwareCost | null {
  const pricing = schema.info["x-pricing"];

  if (!pricing || pricing.currency !== "USD") return null;

  const rates = pricing.rates.filter((rate) => RUNWARE_COST_UNITS[rate.unit]);
  const units = unique(rates.map((rate) => RUNWARE_COST_UNITS[rate.unit]));
  const unit = units.length === 1 ? units[0] : undefined;

  if (!unit) return null;

  return { micros: Math.round(Math.max(...rates.map((rate) => rate.amount)) * MICROS_PER_USD), unit };
}

export function toVendor(schema: RunwareModelSchema): RunwareVendor | null {
  const creator = schema.info["x-creator"];

  return creator ? { id: creator.id, name: creator.name, logoUrl: creator.logo ?? null } : null;
}

export function toSyncUpdate(providerModelKey: string, schema: RunwareModelSchema | null): RunwareModelUpdate {
  if (!schema) return { providerModelKey, active: false, capabilities: null, cost: null, vendor: null };

  return {
    providerModelKey,
    active: schema.info["x-status"] === RUNWARE_LIVE_STATUS,
    capabilities: toCapabilities(schema),
    cost: toCost(schema),
    vendor: toVendor(schema),
  };
}
