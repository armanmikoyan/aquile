import { isOneOf, isRecord } from "@/shared/utils";
import { GENERATION_MODES, GENERATION_TASKS, INPUT_ROLES, MODEL_INPUT_KINDS, TASK_INPUT_ROLES } from "./constants";
import { RUNWARE_PROVIDER, RUNWARE_VEO_MODELS } from "./providers/runware/constants";
import type { ProviderCapabilities, ProviderSyncUpdate } from "./providers/types";
import type {
  CapabilityValidationResult,
  CatalogModel,
  CatalogModelWithCost,
  GenerationMode,
  GenerationSettingsInput,
  GenerationTask,
  InputRole,
  InputSlot,
  ModelCapabilities,
  ModelInputKind,
  ModelRow,
  UpsertProviderModelInput,
} from "./types";

export function isGenerationMode(value: unknown): value is GenerationMode {
  return isOneOf(GENERATION_MODES, value);
}

export function isGenerationTask(value: unknown): value is GenerationTask {
  return isOneOf(GENERATION_TASKS, value);
}

function toTasks(values: readonly string[] | null | undefined): GenerationTask[] {
  return [...new Set((values ?? []).filter(isGenerationTask))];
}

function isInputSlot(value: unknown): value is InputSlot {
  if (!isRecord(value)) return false;

  const { role, kind, min, max } = value;
  const low = Number(min);
  const high = Number(max);

  return (
    isOneOf(INPUT_ROLES, role) &&
    isOneOf(MODEL_INPUT_KINDS, kind) &&
    Number.isInteger(low) &&
    low >= 0 &&
    Number.isInteger(high) &&
    high >= low &&
    high > 0
  );
}

function toInputSlots(value: unknown): InputSlot[] {
  return Array.isArray(value) ? value.filter(isInputSlot).map((slot) => ({ ...slot })) : [];
}

export function mapModelRow(row: ModelRow): CatalogModelWithCost {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    provider: row.provider,
    providerModelKey: row.provider_model_key,
    vendor: row.vendor_id
      ? { id: row.vendor_id, name: row.vendor_name ?? row.vendor_id, logoUrl: row.vendor_logo_url }
      : null,
    capabilities: {
      modes: row.supported_modes.filter(isGenerationMode),
      inputs: row.supported_inputs.filter((kind) => isOneOf(MODEL_INPUT_KINDS, kind)),
      resolutions: row.resolutions,
      durationsSeconds: row.durations_seconds,
      aspectRatios: row.aspect_ratios,
      audio: row.supports_audio,
      tasks: toTasks(row.supported_tasks),
      inputSlots: toInputSlots(row.input_slots),
    },
    presets: row.size_presets,
    active: row.active && row.provider_available,
    updatedAt: row.updated_at,
  };
}

/** Runware allows these combinations explicitly. Independent input slots alone do not imply mixed support. */
export function videoEditReferences(model: CatalogModel) {
  if (
    model.provider !== RUNWARE_PROVIDER ||
    !model.capabilities.tasks.includes("video_to_video") ||
    !model.capabilities.inputSlots.some((slot) => slot.role === "reference_image" && slot.max > 0)
  )
    return;
  switch (model.providerModelKey) {
    case "bytedance:seedance@2.5":
    case "bytedance:seedance@2.6":
    case "bytedance:seedance@2.5-flash":
    case "bytedance:seedance@2.6-flash":
    case "alibaba:happywan@prime":
    case "alibaba:happywan@0":
      return "source";
    case "klingai:kling-video@4.0":
    case "klingai:kling-video@4.0-flash":
      return "selectable";
  }
}

export function toPublicModel(model: CatalogModelWithCost): CatalogModel {
  const { presets, ...publicModel } = model;
  const capabilities = { ...model.capabilities };
  const edit = videoEditReferences(model);
  if (edit) {
    capabilities.videoEditReferences = edit;
    capabilities.tasks = [...capabilities.tasks, "character_swap"];
  }
  if (presets?.length) {
    capabilities.aspectRatiosByResolution = Object.fromEntries(
      capabilities.resolutions.map((resolution) => [
        resolution,
        capabilities.aspectRatios.filter((ratio) =>
          presets.some((size) => size.resolution === resolution && size.aspectRatio === ratio),
        ),
      ]),
    );
  }
  if (model.provider === RUNWARE_PROVIDER && RUNWARE_VEO_MODELS.has(model.providerModelKey)) {
    capabilities.durationsByTask = Object.fromEntries(
      capabilities.tasks.map((task) => [task, durationsForTask(model, task)]),
    );
  }

  return { ...publicModel, capabilities };
}

export function filterModelsByMode(
  models: readonly CatalogModelWithCost[],
  mode?: GenerationMode,
): CatalogModelWithCost[] {
  if (!mode) return [...models];

  return models.filter((model) => model.capabilities.modes.includes(mode));
}

export function filterModelsByProvider(
  models: readonly CatalogModelWithCost[],
  provider: string,
): CatalogModelWithCost[] {
  return models.filter((model) => model.provider === provider);
}

export function toModelCapabilities(capabilities: ProviderCapabilities): ModelCapabilities {
  return {
    modes: capabilities.modes.filter(isGenerationMode),
    inputs: capabilities.inputs.filter((kind) => isOneOf(MODEL_INPUT_KINDS, kind)),
    resolutions: capabilities.resolutions,
    durationsSeconds: capabilities.durationsSeconds,
    aspectRatios: capabilities.aspectRatios,
    audio: capabilities.audio,
    tasks: capabilities.tasks.filter(isGenerationTask),
    inputSlots: capabilities.inputSlots.filter(isInputSlot).map((slot) => ({ ...slot })),
  };
}

export function mergeProviderUpdates(
  models: readonly CatalogModelWithCost[],
  updates: readonly ProviderSyncUpdate[],
): UpsertProviderModelInput[] {
  const byKey = new Map(models.map((model) => [model.providerModelKey, model]));
  const inputs: UpsertProviderModelInput[] = [];

  for (const update of updates) {
    const current = byKey.get(update.providerModelKey);

    if (!current) continue;

    inputs.push({
      slug: current.slug,
      name: current.name,
      summary: current.summary,
      provider: current.provider,
      providerModelKey: current.providerModelKey,
      vendor: update.vendor ?? current.vendor,
      capabilities: update.capabilities ? toModelCapabilities(update.capabilities) : current.capabilities,
      presets: update.capabilities ? update.capabilities.presets : current.presets,
      active: update.active,
    });
  }

  return inputs;
}

function durationsForTask(model: CatalogModel, task?: string | null): number[] {
  const durations = model.capabilities.durationsSeconds;
  if (model.provider !== RUNWARE_PROVIDER || !RUNWARE_VEO_MODELS.has(model.providerModelKey)) return durations;
  // Veo's duration enum is the union of mutually exclusive input modes.
  const allowed =
    task === "video_to_video" || task === "extend_video" ? [7] : task === "reference_image" ? [8] : [4, 6, 8];
  return durations.filter((seconds) => allowed.includes(seconds));
}

function supportsTask(model: CatalogModel, task: GenerationTask) {
  return task === "character_swap" ? !!videoEditReferences(model) : model.capabilities.tasks.includes(task);
}

export function validateModelCapabilities(
  model: CatalogModel & Pick<CatalogModelWithCost, "presets">,
  settings: GenerationSettingsInput,
): CapabilityValidationResult {
  if (!model.active) {
    return {
      ok: false,
      code: "model_inactive",
      message: `Model "${model.slug}" is currently disabled.`,
    };
  }

  const { capabilities } = model;

  if (!capabilities.modes.includes(settings.mode)) {
    return {
      ok: false,
      code: "unsupported_mode",
      message: `Model "${model.slug}" does not support "${settings.mode}" generation.`,
    };
  }

  if (capabilities.resolutions.length > 0 && !capabilities.resolutions.includes(settings.resolution)) {
    return {
      ok: false,
      code: "unsupported_resolution",
      message: `Resolution "${settings.resolution}" is not supported by "${model.slug}".`,
    };
  }

  if (capabilities.aspectRatios.length > 0 && !capabilities.aspectRatios.includes(settings.aspectRatio)) {
    return {
      ok: false,
      code: "unsupported_aspect_ratio",
      message: `Aspect ratio "${settings.aspectRatio}" is not supported by "${model.slug}".`,
    };
  }

  if (
    (model.presets?.length ||
      (model.provider === RUNWARE_PROVIDER &&
        settings.mode !== "audio" &&
        settings.task !== "upscale" &&
        settings.task !== "lip_sync")) &&
    !model.presets?.some(
      ({ resolution, aspectRatio }) =>
        resolution.toLowerCase() === settings.resolution.toLowerCase() && aspectRatio === settings.aspectRatio,
    )
  ) {
    return {
      ok: false,
      code: "unsupported_size",
      message: `Aspect ratio "${settings.aspectRatio}" is unavailable at "${settings.resolution}" for "${model.slug}".`,
    };
  }

  if (settings.mode === "video" || (settings.mode === "audio" && capabilities.durationsSeconds.length > 0)) {
    if (
      typeof settings.durationSeconds !== "number" ||
      !durationsForTask(model, settings.task).includes(settings.durationSeconds)
    ) {
      return {
        ok: false,
        code: "unsupported_duration",
        message: `Duration "${String(settings.durationSeconds ?? "")}" is not supported by "${model.slug}".`,
      };
    }
  } else if (settings.durationSeconds !== undefined && settings.durationSeconds !== null) {
    return {
      ok: false,
      code: "unsupported_duration",
      message: `Duration is not applicable for "${settings.mode}" generation on "${model.slug}".`,
    };
  }

  if (settings.audio && !capabilities.audio) {
    return {
      ok: false,
      code: "unsupported_audio",
      message: `Model "${model.slug}" does not support generated audio.`,
    };
  }

  if (settings.task && !supportsTask(model, settings.task as GenerationTask)) {
    return {
      ok: false,
      code: "unsupported_task",
      message: `Task "${settings.task}" is not supported by "${model.slug}".`,
    };
  }

  if (settings.inputs && settings.inputs.length > 0) {
    const unsupported = settings.inputs.find((kind) => !capabilities.inputs.includes(kind));

    if (unsupported) {
      return {
        ok: false,
        code: "unsupported_input",
        message: `Input kind "${unsupported}" is not supported by "${model.slug}".`,
      };
    }
  }

  return { ok: true, model };
}

export interface InputWithKind {
  durationMs?: number | null;
  role: string;
  kind: ModelInputKind;
}

/**
 * Check the files a client attached against the task the model will run: each
 * role must exist, carry the right kind, stay within its count, and the task's
 * required roles must all be present.
 */
export function validateModelInputs(
  model: CatalogModel,
  task: string | null | undefined,
  inputs: readonly InputWithKind[],
): { ok: true } | { ok: false; code: string; message: string } {
  const slots = model.capabilities.inputSlots;
  const chosen: GenerationTask | null = task ? (isGenerationTask(task) ? task : null) : null;

  if (!chosen && !task && model.provider === RUNWARE_PROVIDER) {
    if (inputs.length || !model.capabilities.tasks.some((candidate) => candidate.startsWith("text_to_"))) {
      return { ok: false, code: "unsupported_task", message: `Choose the input task for "${model.slug}".` };
    }
  }

  if (task && !chosen) {
    return { ok: false, code: "unsupported_task", message: `Task "${task}" is not supported by "${model.slug}".` };
  }

  if (chosen && !supportsTask(model, chosen)) {
    return {
      ok: false,
      code: "unsupported_task",
      message: `Task "${chosen}" is not supported by "${model.slug}".`,
    };
  }

  const byRole = new Map<string, InputSlot>(slots.map((slot) => [slot.role, slot]));
  const allowed = chosen ? new Set<InputRole>(TASK_INPUT_ROLES[chosen]) : null;
  if (chosen === "video_to_video" && videoEditReferences(model)) allowed?.add("reference_image");
  const counts = new Map<string, number>();

  for (const input of inputs) {
    const slot = byRole.get(input.role);

    if (!slot) {
      return { ok: false, code: "unsupported_input", message: `Role "${input.role}" is not used by "${model.slug}".` };
    }

    if (slot.kind !== input.kind) {
      return {
        ok: false,
        code: "unsupported_input",
        message: `Role "${input.role}" needs a ${slot.kind} file, not a ${input.kind}.`,
      };
    }

    if (allowed && !allowed.has(slot.role)) {
      return {
        ok: false,
        code: "unsupported_input",
        message: `Task "${chosen}" does not use a "${input.role}" input.`,
      };
    }

    const count = (counts.get(input.role) ?? 0) + 1;

    if (count > slot.max) {
      return {
        ok: false,
        code: "unsupported_input",
        message: `Add at most ${slot.max} "${input.role}" file${slot.max === 1 ? "" : "s"}.`,
      };
    }

    counts.set(input.role, count);
  }

  if (chosen) {
    for (const role of TASK_INPUT_ROLES[chosen]) {
      const slot = byRole.get(role);
      const required = slot ? Math.max(1, slot.min) : 1;

      if ((counts.get(role) ?? 0) < required) {
        return {
          ok: false,
          code: "missing_input",
          message: `Add the ${role.replaceAll("_", " ")} this task needs.`,
        };
      }
    }
  }

  return { ok: true };
}
