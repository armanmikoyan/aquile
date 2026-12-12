import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { publish, subscribe } from "@/infra/events";
import { logger } from "@/infra/logger";
import { billing } from "@/modules/billing";
import { catalog } from "@/modules/catalog";
import { type AssetView, type MediaKind, media, type OutputFile } from "@/modules/media";
import { pricing } from "@/modules/pricing";
import { templates } from "@/modules/templates";
import { conflict, notFound, toPage, unprocessable } from "@/shared/utils";
import { FAILURE_CODES, GENERATION_ERRORS, GENERATION_EVENTS, QUEUE, TEMPLATE_SOURCE_ROLE } from "./constants";
import type { GenerationProvider, ProviderInput, ProviderJob, ProviderResult } from "./providers/types";
import * as repository from "./repository";
import type {
  CreateGenerationRequest,
  Generation,
  GenerationFinished,
  GenerationInput,
  GenerationListQuery,
  GenerationPage,
  GenerationView,
  TerminalStatus,
} from "./types";
import { retryDelaySeconds, toGenerationView, toProviderJob } from "./utils";

async function inputKinds(userId: string, inputs: GenerationInput[]): Promise<MediaKind[]> {
  const assets = await Promise.all(inputs.map((input) => media.getAsset(userId, input.assetId)));

  if (assets.some((asset) => asset.status !== "ready")) throw unprocessable(GENERATION_ERRORS.inputNotReady);

  return assets.map((asset) => asset.kind);
}

/** Signed assets for these generations, keyed by id, fetched in one batch. */
async function assetsFor(generations: Generation[]): Promise<Map<string, AssetView>> {
  const ids = new Set<string>();

  for (const generation of generations) {
    for (const input of generation.inputs) ids.add(input.assetId);
    if (generation.outputAssetId) ids.add(generation.outputAssetId);
  }

  const ownerId = generations[0]?.userId;
  const owned = ownerId && ids.size > 0 ? await media.getOwnedAssets(ownerId, [...ids]) : [];
  const ownedIds = new Set(owned.map((asset) => asset.id));
  const missing = [...ids].filter((id) => !ownedIds.has(id));
  const shared = missing.length > 0 ? await media.getSharedAssets(missing) : [];

  return new Map([...owned, ...shared].map((asset) => [asset.id, asset]));
}

async function toView(generation: Generation): Promise<GenerationView> {
  return toGenerationView(generation, await assetsFor([generation]));
}

async function toViews(generations: Generation[]): Promise<GenerationView[]> {
  if (generations.length === 0) return [];

  const assets = await assetsFor(generations);

  return generations.map((generation) => toGenerationView(generation, assets));
}

/** Hold the quoted price, then make the job due; a failed hold removes the unpaid job. */
async function admit(generation: Generation): Promise<Generation> {
  if (generation.runAfter) return generation;

  try {
    await billing.reserve({
      userId: generation.userId,
      generationId: generation.id,
      amountMicros: generation.quote.totalMicros,
    });
  } catch (error) {
    await repository.removeUnpaid(generation.id);
    throw error;
  }

  const due = await repository.markDue(generation.id);

  if (!due) throw conflict(GENERATION_ERRORS.retry);

  return due;
}

/**
 * Quote, record and queue a generation once its price is held. The same
 * idempotency key returns the generation it first created, at the price first quoted.
 */
export async function createGeneration(
  userId: string,
  idempotencyKey: string,
  request: CreateGenerationRequest,
): Promise<GenerationView> {
  const existing = await repository.findByIdempotencyKey(userId, idempotencyKey);

  if (existing) return toView(await admit(existing));

  const kinds = await inputKinds(userId, request.inputs);

  await catalog.validateGenerationInputs(
    request.modelId,
    request.settings.task,
    request.inputs.map((input, index) => ({ role: input.role, kind: kinds[index]! })),
  );

  if (request.templateId) await templates.getTemplate(request.templateId);

  const quote = await pricing.calculateQuote({
    kind: request.kind,
    modelId: request.modelId,
    settings: { ...request.settings, inputs: kinds },
    templateId: request.templateId,
    quantity: 1,
  });

  const created =
    (await repository.insert({
      id: randomUUID(),
      userId,
      idempotencyKey,
      kind: request.kind,
      prompt: request.prompt,
      templateId: request.templateId,
      modelId: quote.modelId,
      settings: request.settings,
      inputs: request.inputs,
      quote,
    })) ?? (await repository.findByIdempotencyKey(userId, idempotencyKey));

  if (!created) throw conflict(GENERATION_ERRORS.retry);

  return toView(await admit(created));
}

export async function listGenerations(userId: string, query: GenerationListQuery): Promise<GenerationPage> {
  const status = query.status;

  if (status === "active") {
    const active = await repository.listActiveForUser(userId);

    return { generations: await toViews(active), nextCursor: null, total: active.length };
  }

  const [rows, total] = await Promise.all([
    repository.listForUser(userId, query.limit + 1, query.cursor, status, query.mode),
    repository.countForUser(userId, status, query.mode),
  ]);
  const page = toPage(rows, query.limit);

  return { generations: await toViews(page.items), nextCursor: page.nextCursor, total };
}

/** One of the user's generations; another user's is reported as not found. */
export async function getGeneration(userId: string, generationId: string): Promise<GenerationView> {
  const generation = await repository.findForUser(userId, generationId);

  if (!generation) throw notFound(GENERATION_ERRORS.notFound);

  return toView(generation);
}

/** The generation behind one of the user's output assets; missing or another user's is not found. */
export async function getGenerationForAsset(userId: string, assetId: string): Promise<GenerationView> {
  const generation = await repository.findByOutputAssetForUser(userId, assetId);

  if (!generation) throw notFound(GENERATION_ERRORS.notFound);

  return toView(generation);
}

/** Remove a finished generation and its output asset; an active one is refused. */
export async function deleteGeneration(userId: string, generationId: string): Promise<void> {
  const generation = await repository.findForUser(userId, generationId);

  if (!generation) throw notFound(GENERATION_ERRORS.notFound);

  if (generation.status === "queued" || generation.status === "running") {
    throw conflict(GENERATION_ERRORS.notFinished);
  }

  const removed = await repository.deleteFinishedForUser(userId, generationId);

  if (!removed) throw notFound(GENERATION_ERRORS.notFound);

  if (removed.outputAssetId) await media.deleteOwnedAsset(userId, removed.outputAssetId);
}

function announce(generation: Generation, status: TerminalStatus): void {
  publish<GenerationFinished>(GENERATION_EVENTS.finished, {
    generationId: generation.id,
    userId: generation.userId,
    status,
    failureCode: generation.failureCode,
  });
}

async function succeed(job: Generation, output: OutputFile): Promise<void> {
  const asset = await media.registerOutput(job.userId, output);
  const done = await repository.finish(job.id, job.attempts, {
    status: "succeeded",
    failureCode: null,
    outputAssetId: asset.id,
  });

  if (!done) return;

  await billing.capture(job.id);
  announce(done, "succeeded");
  logger.info({ generationId: done.id, status: done.status }, "Generation job finished");
}

async function fail(job: Generation, failureCode: string): Promise<void> {
  const done = await repository.finish(job.id, job.attempts, { status: "failed", failureCode, outputAssetId: null });

  if (!done) return;

  await billing.release(job.id);
  announce(done, "failed");
  logger.info({ generationId: done.id, status: done.status, failureCode: done.failureCode }, "Generation job finished");
}

type PreparedJob = { ok: true; job: ProviderJob } | { ok: false; code: string };

/**
 * Resolve what a provider needs from what we stored: the model's provider key
 * and a fetchable URL for every input, including a template's source for an edit.
 */
async function prepareJob(generation: Generation): Promise<PreparedJob> {
  const model = await catalog.getModel(generation.modelId, true);

  const inputIds = generation.inputs.map((input) => input.assetId);
  const owned = await media.getOwnedAssets(generation.userId, inputIds);
  const ownedIds = new Set(owned.map((asset) => asset.id));
  const shared = inputIds.some((id) => !ownedIds.has(id))
    ? await media.getSharedAssets(inputIds.filter((id) => !ownedIds.has(id)))
    : [];
  const byId = new Map([...owned, ...shared].map((asset) => [asset.id, asset]));
  const inputs: ProviderInput[] = [];

  for (const input of generation.inputs) {
    const asset = byId.get(input.assetId);

    if (!asset?.url) return { ok: false, code: FAILURE_CODES.inputMissing };

    inputs.push({ assetId: input.assetId, role: input.role, url: asset.url });
  }

  if (generation.kind === "edit" && generation.templateId) {
    const template = await templates.getTemplate(generation.templateId);

    if (!template.source.url) return { ok: false, code: FAILURE_CODES.templateMissing };

    inputs.push({ assetId: template.source.id, role: TEMPLATE_SOURCE_ROLE, url: template.source.url });
  }

  return { ok: true, job: toProviderJob(generation, model.providerModelKey, inputs) };
}

async function render(provider: GenerationProvider, job: Generation): Promise<ProviderResult> {
  const prepared = await prepareJob(job);

  if (!prepared.ok) return { ok: false, code: prepared.code, retryable: false };

  try {
    return await provider.run(prepared.job);
  } catch (error) {
    logger.warn({ err: error, generationId: job.id, provider: provider.name }, "Provider run failed");

    return { ok: false, code: FAILURE_CODES.providerError, retryable: true };
  }
}

/**
 * Claim one due job and carry it to its next state: succeeded and charged,
 * queued again for a retry, or failed and refunded. False when nothing is due.
 */
export async function processNextJob(provider: GenerationProvider): Promise<boolean> {
  const job = await repository.claimNext(QUEUE.leaseSeconds);

  if (!job) return false;

  logger.info(
    { generationId: job.id, attempt: job.attempts, provider: provider.name, kind: job.kind },
    "Generation job started",
  );

  if (job.attempts > QUEUE.maxAttempts) {
    await fail(job, FAILURE_CODES.attemptsExhausted);
    return true;
  }

  const result = await render(provider, job);

  if (result.ok) {
    await succeed(job, result.output);
  } else if (result.retryable && job.attempts < QUEUE.maxAttempts) {
    await repository.requeue(job.id, job.attempts, retryDelaySeconds(job.attempts));
  } else {
    await fail(job, result.code);
  }

  return true;
}

async function step(provider: GenerationProvider): Promise<boolean> {
  try {
    return await processNextJob(provider);
  } catch (error) {
    logger.error({ err: error }, "Generation job failed; its lease will expire and it will be claimed again");
    return false;
  }
}

/** Run due jobs through `provider` back to back until `signal` aborts, pausing while the queue is empty. */
export async function runWorker(signal: AbortSignal, provider: GenerationProvider): Promise<void> {
  logger.info({ provider: provider.name, idleDelayMs: QUEUE.idleDelayMs }, "Generation worker loop running");

  while (!signal.aborted) {
    if (!(await step(provider))) await sleep(QUEUE.idleDelayMs, undefined, { signal }).catch(() => undefined);
  }
}

/** Run `handler` whenever a generation succeeds or fails; returns a function that stops listening. */
export function onFinished(handler: (event: GenerationFinished) => Promise<void> | void): () => void {
  return subscribe(GENERATION_EVENTS.finished, handler);
}
