import { speechVoices } from "@aquile/contracts/workflows";
import { catalog } from "@/modules/catalog";
import type { AssetView } from "@/modules/media";
import type { ParseResult } from "@/shared/types";
import { isNonEmptyText, isOneOf, isRecord, isUuid, parseFailure, parsePageQuery, toIsoString } from "@/shared/utils";
import { GENERATION_ERRORS, GENERATION_KINDS, GENERATION_STATUS, LIMITS, QUEUE } from "./constants";
import type { ProviderInput, ProviderJob } from "./providers/types";
import type {
  CreateGenerationRequest,
  Generation,
  GenerationInput,
  GenerationListQuery,
  GenerationRow,
  GenerationSettings,
  GenerationView,
} from "./types";

const LIST_STATUSES = ["active", "completed", ...Object.values(GENERATION_STATUS)] as const;

export function parseGenerationListQuery(query: unknown): ParseResult<GenerationListQuery> {
  const page = parsePageQuery(query);

  if (!page.ok) return page;

  const status = isRecord(query) ? query.status : undefined;
  const mode = isRecord(query) ? query.mode : undefined;

  if (isRecord(query) && query.ids !== undefined) {
    const ids = typeof query.ids === "string" ? query.ids.split(",") : [];
    if (
      !ids.length ||
      ids.length > 20 ||
      !ids.every(isUuid) ||
      status !== undefined ||
      mode !== undefined ||
      query.cursor !== undefined ||
      query.limit !== undefined
    ) {
      return parseFailure("Expected up to 20 generation IDs without other filters.");
    }
    return { ok: true, value: { ...page.value, status: null, mode: null, ids: [...new Set(ids)] } };
  }

  let parsedStatus: GenerationListQuery["status"] = null;
  let parsedMode: GenerationListQuery["mode"] = null;

  if (status !== undefined) {
    if (!isOneOf(LIST_STATUSES, status)) return parseFailure(GENERATION_ERRORS.invalidStatus);
    parsedStatus = status;
  }
  if (mode !== undefined) {
    if (!catalog.isGenerationMode(mode)) return parseFailure(GENERATION_ERRORS.invalidMode);
    parsedMode = mode;
  }

  return { ok: true, value: { ...page.value, status: parsedStatus, mode: parsedMode } };
}

export function parseIdempotencyKey(value: unknown): ParseResult<string> {
  if (value === undefined) return parseFailure(GENERATION_ERRORS.missingKey);
  if (!isNonEmptyText(value, LIMITS.idempotencyKeyLength)) return parseFailure(GENERATION_ERRORS.invalidKey);

  return { ok: true, value: value.trim() };
}

function parsePrompt(value: unknown): string | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string" || value.length > LIMITS.promptLength) return undefined;

  return value.trim() || null;
}

function parseSettings(value: unknown): GenerationSettings | null {
  if (!isRecord(value)) return null;

  const { mode, resolution, aspectRatio, durationSeconds = null, audio = false, task = null } = value;

  if (
    !catalog.isGenerationMode(mode) ||
    !isNonEmptyText(resolution, LIMITS.settingLength) ||
    !isNonEmptyText(aspectRatio, LIMITS.settingLength)
  ) {
    return null;
  }
  if (durationSeconds !== null && !(Number.isInteger(durationSeconds) && Number(durationSeconds) > 0)) return null;
  if (typeof audio !== "boolean") return null;
  if (task !== null && !catalog.isGenerationTask(task)) return null;

  const { voice, lyrics, orientation, keepOriginalSound } = value;
  if (
    voice !== undefined &&
    (task !== "text_to_speech" || typeof voice !== "string" || !speechVoices.some((item) => item.value === voice))
  )
    return null;
  if (lyrics !== undefined && (task !== "text_to_music" || typeof lyrics !== "string" || lyrics.length > 3500))
    return null;
  if (orientation !== undefined && (task !== "motion_control" || (orientation !== "image" && orientation !== "video")))
    return null;
  if (keepOriginalSound !== undefined && (task !== "motion_control" || typeof keepOriginalSound !== "boolean"))
    return null;
  const format = value.outputFormat;
  if (format !== undefined && (task !== "upscale" || (format !== "PNG" && format !== "JPG" && format !== "WEBP")))
    return null;
  return {
    mode,
    resolution,
    aspectRatio,
    durationSeconds: durationSeconds as number | null,
    audio,
    task,
    ...(typeof voice === "string" ? { voice } : {}),
    ...(typeof lyrics === "string" && lyrics.trim() ? { lyrics: lyrics.trim() } : {}),
    ...(orientation === "video" || orientation === "image" ? { orientation } : {}),
    ...(typeof keepOriginalSound === "boolean" ? { keepOriginalSound } : {}),
    ...(format ? { outputFormat: format } : {}),
  };
}

function parseInput(value: unknown): GenerationInput | null {
  if (!isRecord(value)) return null;

  const { assetId, role } = value;

  if (typeof assetId !== "string" || !isUuid(assetId) || !isNonEmptyText(role, LIMITS.roleLength)) return null;

  return { assetId, role: role.trim() };
}

function parseInputs(value: unknown): GenerationInput[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > LIMITS.inputs) return null;

  const inputs = value.map(parseInput);

  return inputs.every((input) => input !== null) ? inputs : null;
}

/** A create request from the JSON body: `{ kind, prompt?, modelId, settings, inputs? }`. */
export function parseCreateRequest(body: unknown): ParseResult<CreateGenerationRequest> {
  if (!isRecord(body)) return parseFailure(GENERATION_ERRORS.missingBody);

  const kind = body.kind;
  const prompt = parsePrompt(body.prompt);
  const modelId = body.modelId;
  const maxPriceMicros = body.maxPriceMicros;
  const settings = parseSettings(body.settings);
  const inputs = parseInputs(body.inputs);

  if (!isOneOf(GENERATION_KINDS, kind)) return parseFailure(GENERATION_ERRORS.invalidKind);
  if (prompt === undefined) return parseFailure(GENERATION_ERRORS.invalidPrompt);
  if (!isNonEmptyText(modelId, LIMITS.modelIdLength)) return parseFailure(GENERATION_ERRORS.invalidModel);
  if (
    maxPriceMicros !== undefined &&
    (typeof maxPriceMicros !== "number" || !Number.isSafeInteger(maxPriceMicros) || maxPriceMicros < 0)
  ) {
    return parseFailure(GENERATION_ERRORS.invalidMaxPrice);
  }
  if (!settings) return parseFailure(GENERATION_ERRORS.invalidSettings);
  if (!inputs) return parseFailure(GENERATION_ERRORS.invalidInputs);
  if (!prompt && !inputs.length) return parseFailure(GENERATION_ERRORS.nothingToGenerate);

  return { ok: true, value: { kind, prompt, modelId: modelId.trim(), settings, inputs, maxPriceMicros } };
}

function toNullableIso(value: Date | string | null): string | null {
  return value === null ? null : toIsoString(value);
}

export function mapGenerationRow(row: GenerationRow): Generation {
  return {
    id: row.id,
    userId: row.user_id,
    idempotencyKey: row.idempotency_key,
    requestHash: row.request_hash,
    kind: row.kind,
    prompt: row.prompt,
    modelId: row.model_id,
    settings: { ...row.settings, task: row.settings.task ?? null },
    inputs: row.inputs,
    quote: row.quote,
    status: row.status,
    failureCode: row.failure_code,
    outputAssetId: row.output_asset_id,
    attempts: row.attempts,
    providerSubmitted: row.provider_submitted,
    ...(row.provider_submitted_at ? { submittedAt: new Date(row.provider_submitted_at).toISOString() } : {}),
    reconcileAfter: toNullableIso(row.reconcile_after),
    runAfter: toNullableIso(row.run_after),
    createdAt: toIsoString(row.created_at),
    completedAt: toNullableIso(row.completed_at),
  };
}

export function toGenerationView(generation: Generation, assets: ReadonlyMap<string, AssetView>): GenerationView {
  return {
    id: generation.id,
    kind: generation.kind,
    status: generation.status,
    prompt: generation.prompt,
    modelId: generation.modelId,
    settings: generation.settings,
    inputs: generation.inputs.map((input) => {
      const asset = assets.get(input.assetId);

      return { ...input, url: asset?.url ?? null, kind: asset?.kind ?? null };
    }),
    priceMicros: generation.quote.totalMicros,
    currency: generation.quote.currency,
    output: generation.outputAssetId ? (assets.get(generation.outputAssetId) ?? null) : null,
    outputAssetId: generation.outputAssetId,
    failureCode: generation.failureCode,
    createdAt: generation.createdAt,
    completedAt: generation.completedAt,
  };
}

export function toProviderJob(generation: Generation, providerModelKey: string, inputs: ProviderInput[]): ProviderJob {
  return {
    generationId: generation.id,
    modelId: generation.modelId,
    providerModelKey,
    prompt: generation.prompt,
    settings: generation.settings,
    inputs,
  };
}

/** Seconds to wait before running a job again after its `attempt`-th try failed. */
export function retryDelaySeconds(attempt: number): number {
  const delays = QUEUE.retryDelaysSeconds;

  return delays[Math.min(Math.max(attempt, 1), delays.length) - 1];
}
