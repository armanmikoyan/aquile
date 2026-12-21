import { isRecord, isWholeNumber } from "@/shared/utils";
import type { SizePreset } from "../../types";
import {
  MICROS_PER_USD,
  RUNWARE_AUDIO_CAPABILITY,
  RUNWARE_COST_UNITS,
  RUNWARE_LIVE_STATUS,
  RUNWARE_MODES,
  RUNWARE_MUSIC_MODELS,
  RUNWARE_PRESET_TITLE,
  RUNWARE_SPEECH_MODELS,
  RUNWARE_SPEECH_SUPPORTED,
  RUNWARE_TASKS,
  RUNWARE_VEO_MODELS,
} from "./constants";
import type {
  RunwareCapabilities,
  RunwareCost,
  RunwareInputSlot,
  RunwareModelSchema,
  RunwareModelUpdate,
  RunwareProperty,
  RunwareTaskSchema,
  RunwareVendor,
} from "./types";

function unique<T>(values: readonly T[]): T[] {
  return [...new Set(values)];
}

export function sizePresets(node: unknown): SizePreset[] {
  if (Array.isArray(node)) return node.flatMap(sizePresets);
  if (!isRecord(node)) return [];

  const match = typeof node.title === "string" ? RUNWARE_PRESET_TITLE.exec(node.title) : null;
  if (match && isRecord(node.properties)) {
    const { width, height } = node.properties;
    if (
      isRecord(width) &&
      isWholeNumber(width.const) &&
      width.const > 0 &&
      isRecord(height) &&
      isWholeNumber(height.const) &&
      height.const > 0
    ) {
      return [{ resolution: match[1], aspectRatio: match[2], width: width.const, height: height.const }];
    }
  }

  return Object.values(node).flatMap(sizePresets);
}

export function durationOptions(property: RunwareProperty | undefined): number[] {
  if (!property) return [];

  if (isWholeNumber(property.const) && property.const > 0) return [property.const];
  const listed = property.enum?.filter((value): value is number => isWholeNumber(value) && value > 0);

  if (listed?.length) return listed;

  const { minimum, maximum } = property;

  if (Number.isInteger(minimum) && Number.isInteger(maximum) && minimum !== undefined && maximum !== undefined) {
    const first = Math.max(1, minimum);
    return Array.from({ length: Math.max(0, maximum - first + 1) }, (_, index) => first + index);
  }

  return unique((property.oneOf ?? []).flatMap(durationOptions));
}

function slotMax(property: RunwareProperty, fallback = 1): number {
  return Number.isInteger(property.maxItems) && (property.maxItems as number) > 0
    ? (property.maxItems as number)
    : fallback;
}

/**
 * Turn a model's `inputs` schema into the files the studio asks for: frames
 * (first, and last when supported), reference images, and a source video.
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

  return slots;
}

/** Provider task tags plus the variants implied by the available slots. */
export function taskVariants(
  tags: readonly string[],
  modes: readonly string[],
  slots: readonly RunwareInputSlot[],
  providerModelKey = "",
): string[] {
  const found = new Set<string>();

  for (const tag of tags) {
    const task = RUNWARE_TASKS[tag];

    if (task && modes.includes(RUNWARE_MODES[tag])) found.add(task);
  }

  const roles = new Set(slots.map((slot) => slot.role));
  const hasVideo = modes.includes("video");
  const hasImage = modes.includes("image");
  const hasAudio = modes.includes("audio");

  if (!roles.has("first_frame")) found.delete("image_to_video");
  if (!roles.has("reference_image")) found.delete("image_to_image");
  if (!roles.has("source_video")) found.delete("video_to_video");
  if (hasVideo && roles.has("first_frame") && roles.has("last_frame")) found.add("first_last_frame");
  if ((hasVideo || hasImage) && roles.has("reference_image")) found.add("reference_image");
  if (hasVideo && roles.has("source_video")) found.add("video_to_video");

  if (hasAudio && found.has("text_to_audio")) {
    if (RUNWARE_SPEECH_MODELS.test(providerModelKey)) found.add("text_to_speech");
    if (RUNWARE_MUSIC_MODELS.test(providerModelKey)) found.add("text_to_music");
  }

  return [...found];
}

/** Reject audio schemas that need a voice, lyrics or other settings we cannot supply. */
function supportsAudioRequest(task: RunwareTaskSchema, key: string): boolean {
  const properties = task.properties ?? {};
  const speech = properties.speech;
  if (speech || RUNWARE_SPEECH_MODELS.test(key)) {
    if (!RUNWARE_SPEECH_SUPPORTED.has(key) || !speech?.properties?.text) return false;
    const voices = speech.properties.voice?.enum;
    if (key === "minimax:speech@2.8" && voices && !voices.includes("English_expressive_narrator")) return false;
    if (speech.required?.some((name) => name !== "text" && !(name === "voice" && key === "minimax:speech@2.8"))) {
      return false;
    }
  } else if (!properties.positivePrompt) {
    return false;
  }

  const fields = [
    "taskType",
    "taskUUID",
    "model",
    "deliveryMethod",
    "outputFormat",
    speech ? "speech" : "positivePrompt",
  ];
  if (!speech && durationOptions(properties.duration).length) fields.push("duration");
  return (task.required ?? []).every((name) => fields.includes(name));
}

export function toCapabilities(
  schema: RunwareModelSchema,
  providerModelKey = schema.info["x-air-id"],
): RunwareCapabilities {
  const task = schema.components.schemas.RequestBody.items;
  const properties = task.properties ?? {};
  const tags = schema.info["x-capabilities"];
  const resolutionEnum = properties.resolution?.enum?.filter((value): value is string => typeof value === "string");
  // Keep the enum's spelling (pricing uses it), even when the title says "4K" and the enum says "4k".
  const presets = sizePresets(task.allOf ?? []).map((preset) => ({
    ...preset,
    resolution:
      resolutionEnum?.find((key) => key.toLowerCase() === preset.resolution.toLowerCase()) ?? preset.resolution,
  }));
  const outputFormats = properties.outputFormat?.enum?.filter((value): value is string => typeof value === "string");
  const taskType = properties.taskType?.const;
  const modes = unique(tags.flatMap((tag): string[] => (RUNWARE_MODES[tag] ? [RUNWARE_MODES[tag]] : []))).filter(
    (mode) => !taskType || taskType === `${mode}Inference`,
  );
  const inputProperties = properties.inputs?.properties ?? {};
  const variants = schema.info["x-modes"];
  const isAudio = modes.includes("audio");
  const slots = isAudio
    ? []
    : inputSlots(
        Object.fromEntries(
          Object.entries(inputProperties).filter(
            ([key]) => !variants || variants.some(({ inputs }) => inputs.length === 1 && inputs[0] === key),
          ),
        ),
      );
  const presetsResolution = unique(presets.map((preset) => preset.resolution));
  const presetsAspect = unique(presets.map((preset) => preset.aspectRatio));
  const supportsText =
    !task.required?.includes("inputs") && (!variants || variants.some(({ inputs }) => !inputs.length));
  const tasks = taskVariants(tags, modes, slots, providerModelKey).filter(
    (name) => !name.startsWith("text_to_") || supportsText,
  );
  const audioSetting = RUNWARE_VEO_MODELS.has(providerModelKey)
    ? properties.providerSettings?.properties?.google?.properties?.generateAudio
    : properties.settings?.properties?.audio;

  return {
    modes,
    inputs: unique(slots.map((slot) => slot.kind)),
    presets,
    resolutions: isAudio ? (outputFormats ?? []) : presetsResolution,
    durationsSeconds: durationOptions(properties.duration),
    aspectRatios: presetsAspect.length > 0 ? presetsAspect : isAudio ? ["1:1"] : [],
    audio: tags.includes(RUNWARE_AUDIO_CAPABILITY) && Boolean(audioSetting),
    tasks: isAudio && !supportsAudioRequest(task, providerModelKey) ? [] : tasks,
    inputSlots: slots,
  };
}

/**
 * The highest output rate, so a margin set against it holds at every resolution
 * and option. Input surcharges, such as per reference image, are left out.
 */
export function toCost(schema: RunwareModelSchema): RunwareCost | null {
  const pricing = schema.info["x-pricing"];

  // Some models publish measured examples without a billable unit rate.
  if (pricing?.currency !== "USD" || !Array.isArray(pricing.rates)) return null;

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

  const capabilities = toCapabilities(schema, providerModelKey);
  const [mode] = capabilities.modes;
  const supported =
    capabilities.modes.length === 1 &&
    capabilities.tasks.length > 0 &&
    capabilities.resolutions.length > 0 &&
    (mode !== "video" || capabilities.durationsSeconds.length > 0);

  return {
    providerModelKey,
    active: schema.info["x-status"] === RUNWARE_LIVE_STATUS && supported,
    capabilities,
    cost: toCost(schema),
    vendor: toVendor(schema),
  };
}
