import { badRequest, isUuid, notFound } from "@/shared/utils";
import { GENERATION_MODES, MODEL_WRITE_BATCH_SIZE } from "./constants";
import { getProviderAdapter, listProviderAdapters, registerProviderAdapter as registerAdapter } from "./providers";
import type { CatalogProviderAdapter } from "./providers/types";
import * as repository from "./repository";
import type { CatalogModel, CatalogModelWithCost, GenerationSettingsInput, UpsertProviderModelInput } from "./types";
import {
  filterModelsByMode,
  filterModelsByProvider,
  isGenerationMode,
  mergeProviderUpdates,
  toPublicModel,
  validateModelCapabilities,
  validateModelInputs,
  videoEditReferences,
  type InputWithKind,
} from "./utils";

export async function listActiveModels(mode?: string): Promise<CatalogModel[]> {
  if (mode !== undefined && mode !== "" && !isGenerationMode(mode)) {
    throw badRequest(`Invalid mode. Expected one of: ${GENERATION_MODES.join(", ")}.`);
  }

  const models = filterModelsByMode(await repository.listActive(), isGenerationMode(mode) ? mode : undefined);

  return models.map(toPublicModel);
}

export async function getModel(idOrSlug: string): Promise<CatalogModel> {
  const model = await getStoredModel(idOrSlug);
  if (!model.active) throw notFound("Model not found.");
  return toPublicModel(model);
}

/** Internal lookup also supports resuming a previously accepted job on a retired model. */
export async function getStoredModel(idOrSlug: string): Promise<CatalogModelWithCost> {
  const key = idOrSlug.trim();
  const model = key ? (isUuid(key) ? await repository.findById(key) : await repository.findBySlug(key)) : null;

  if (!model) {
    throw notFound("Model not found.");
  }

  return model;
}

export async function validateGenerationSettings(
  idOrSlug: string,
  settings: GenerationSettingsInput,
  inputs?: readonly InputWithKind[],
): Promise<CatalogModel> {
  const model = await getStoredModel(idOrSlug);
  if (inputs) validateGenerationInputs(model, settings.task, inputs);
  if (
    settings.task === "motion_control" ||
    settings.task === "lip_sync" ||
    settings.task === "video_to_audio" ||
    ((settings.task === "video_to_video" || settings.task === "character_swap") &&
      videoEditReferences(model) === "source")
  ) {
    const role = settings.task === "lip_sync" && model.slug === "kling-lip-sync" ? "source_audio" : "source_video";
    const ms = inputs?.find((input) => input.role === role)?.durationMs;
    if (inputs && !ms && ["motion_control", "lip_sync", "video_to_audio"].includes(settings.task))
      throw badRequest("Media duration is required for this workflow.");
    if (ms && Math.round(ms / 1000) !== settings.durationSeconds) {
      throw badRequest("The duration must match the source media.");
    }
  }
  const result = validateModelCapabilities(model, settings);

  if (!result.ok) {
    throw badRequest(result.message);
  }

  return result.model;
}

/** Check a task's attached files against the model's declared slots. */
function validateGenerationInputs(
  model: CatalogModelWithCost,
  task: string | null | undefined,
  inputs: readonly InputWithKind[],
): void {
  const result = validateModelInputs(model, task, inputs);

  if (!result.ok) throw badRequest(result.message);
}

export async function setModelActive(id: string, active: boolean): Promise<CatalogModelWithCost> {
  const updated = await repository.setActive(id, active);

  if (!updated) {
    throw notFound("Model not found.");
  }

  return updated;
}

export async function syncProviderModels(inputs: readonly UpsertProviderModelInput[]): Promise<CatalogModelWithCost[]> {
  const updated: CatalogModelWithCost[] = [];
  for (let i = 0; i < inputs.length; i += MODEL_WRITE_BATCH_SIZE) {
    updated.push(...(await repository.upsertProviderModels(inputs.slice(i, i + MODEL_WRITE_BATCH_SIZE))));
  }
  return updated;
}

export function registerProviderAdapter(adapter: CatalogProviderAdapter): void {
  registerAdapter(adapter);
}

export async function syncFromProvider(
  provider: string,
  adapter?: CatalogProviderAdapter,
): Promise<CatalogModelWithCost[]> {
  const resolved = adapter ?? getProviderAdapter(provider);

  if (!resolved) {
    throw notFound(`No catalog provider adapter registered for "${provider}".`);
  }

  const scoped = filterModelsByProvider(await repository.listAll(), provider);

  if (scoped.length === 0) return [];

  const remoteUpdates = await resolved.fetchModelUpdates(scoped);

  if (remoteUpdates.length === 0) return [];

  return syncProviderModels(mergeProviderUpdates(scoped, remoteUpdates));
}

export async function syncAllProviders(): Promise<CatalogModelWithCost[]> {
  const synced: CatalogModelWithCost[] = [];

  for (const adapter of listProviderAdapters()) {
    synced.push(...(await syncFromProvider(adapter.provider, adapter)));
  }

  return synced;
}
