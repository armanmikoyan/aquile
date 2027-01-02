import { config } from "@/infra/config";
import { promptRules } from "@aquile/contracts/prompt";
import { consumeGenerations, enqueueGeneration, queueEnvironment } from "@/infra/queue";
import { claimSchedule } from "@/infra/database/schedule";
import { transaction } from "@/infra/database";
import { createHash, randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { logger } from "@/infra/logger";
import { billing } from "@/modules/billing";
import { catalog } from "@/modules/catalog";
import { type AssetView, media, type OutputFile } from "@/modules/media";
import { pricing } from "@/modules/pricing";
import { conflict, isRecord, notFound, toPage, unprocessable } from "@/shared/utils";
import { FAILURE_CODES, GENERATION_ERRORS, QUEUE } from "./constants";
import type { GenerationProvider, ProviderInput, ProviderJob, ProviderResult } from "./providers/types";
import * as repository from "./repository";
import type {
  CreateGenerationRequest,
  Generation,
  GenerationInput,
  GenerationListQuery,
  GenerationView,
  TerminalStatus,
} from "./types";
import { retryDelaySeconds, toGenerationView, toProviderJob } from "./utils";

async function generationInputs(userId: string, inputs: GenerationInput[]) {
  const assets = await media.getVisibleAssets(
    userId,
    inputs.map((input) => input.assetId),
  );
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  return inputs.map(({ assetId, role }) => {
    const asset = byId.get(assetId);
    if (!asset) throw unprocessable(GENERATION_ERRORS.inputNotReady);
    return {
      role,
      kind: asset.kind,
      ...(role === "source_video" && asset.durationMs ? { durationMs: asset.durationMs } : {}),
    };
  });
}
/** Signed assets for these generations, keyed by id, fetched in one batch. */
async function assetsFor(generations: Generation[]): Promise<Map<string, AssetView>> {
  const ids = new Set<string>();

  for (const generation of generations) {
    for (const input of generation.inputs) ids.add(input.assetId);
    if (generation.outputAssetId) ids.add(generation.outputAssetId);
  }

  const ownerId = generations[0]?.userId;
  const assets = ownerId && ids.size ? await media.getVisibleAssets(ownerId, [...ids]) : [];
  return new Map(assets.map((asset) => [asset.id, asset]));
}

async function toView(generation: Generation): Promise<GenerationView> {
  return toGenerationView(generation, await assetsFor([generation]));
}

async function toViews(generations: Generation[]): Promise<GenerationView[]> {
  if (generations.length === 0) return [];

  const assets = await assetsFor(generations);

  return generations.map((generation) => toGenerationView(generation, assets));
}

/** Only a definitive refusal proves the hold did not commit. Ambiguous failures are reconciled. */
async function admit(generation: Generation): Promise<Generation> {
  if (generation.runAfter) return generation;

  try {
    await billing.reserve({
      userId: generation.userId,
      generationId: generation.id,
      amountMicros: generation.quote.totalMicros,
    });
  } catch (error) {
    if (isRecord(error) && error.status === 402 && (await billing.cancelIfUnfunded(generation.userId, generation.id))) {
      await repository.removeUnpaid(generation.id);
    }
    throw error;
  }

  const due = await repository.markDue(generation.id);

  if (!due) throw conflict(GENERATION_ERRORS.retry);

  return due;
}

/** Active jobs never consume slots in the completed history cursor. */
export async function getHistory(userId: string, mode: string, limit: number) {
  const rows = await repository.historyForUser(userId, mode, limit + 1);
  const active = rows.filter((row) => row.status === "queued" || row.status === "running");
  const page = toPage(
    rows.filter((row) => row.status === "succeeded" || row.status === "failed"),
    limit,
  );
  return { generations: await toViews([...active, ...page.items]), nextCursor: page.nextCursor };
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
  const requestHash = createHash("sha256")
    .update(
      JSON.stringify(request, (_, value) =>
        value && typeof value === "object" && !Array.isArray(value)
          ? Object.fromEntries(
              Object.keys(value)
                .toSorted()
                .map((key) => [key, value[key]]),
            )
          : value,
      ),
    )
    .digest("hex");
  async function replay(job: Generation) {
    if (job.requestHash && job.requestHash !== requestHash)
      throw conflict("This submission key belongs to another request.");
    return toView(await admit(job));
  }
  const existing = await repository.findByIdempotencyKey(userId, idempotencyKey);

  if (existing) return replay(existing);

  const inputs = await generationInputs(userId, request.inputs);

  const quote = await pricing.calculateQuote(
    {
      kind: request.kind,
      modelId: request.modelId,
      ...(request.settings.mode === "audio" ? { prompt: request.prompt } : {}),
      settings: { ...request.settings, inputs: inputs.map((input) => input.kind) },
      quantity: 1,
    },
    inputs,
  );

  const model = catalog.findPinnedModel(quote.modelId);
  if (model) {
    const { error } = promptRules(model.slug, request.settings.task, request.inputs, request.prompt);
    if (error) throw unprocessable(error);
  }
  if (request.maxPriceMicros !== undefined && quote.totalMicros > request.maxPriceMicros) {
    throw conflict(GENERATION_ERRORS.priceChanged);
  }

  const created = await transaction(async (tx) => {
    const inserted = await repository.insert(
      {
        id: randomUUID(),
        userId,
        idempotencyKey,
        requestHash,
        kind: request.kind,
        prompt: request.prompt,
        modelId: quote.modelId,
        settings: request.settings,
        inputs: request.inputs,
        quote,
      },
      tx,
    );

    if (!inserted) return null;

    await billing.reserve({ userId, generationId: inserted.id, amountMicros: quote.totalMicros }, tx);
    const due = await repository.markDue(inserted.id, tx);
    if (!due) throw conflict(GENERATION_ERRORS.retry);

    if (config.queueDriver() === "pg-boss") {
      await repository.assignQueue(tx, due.id, queueEnvironment());
      await enqueueGeneration(tx, due.id, due.settings.mode);
    }

    return due;
  });

  if (created) return toView(created);

  // A concurrent submission may have committed while this transaction waited.
  const duplicate = await repository.findByIdempotencyKey(userId, idempotencyKey);
  if (!duplicate) throw conflict(GENERATION_ERRORS.retry);

  return replay(duplicate);
}

export async function listGenerations(userId: string, query: GenerationListQuery) {
  const status = query.status;

  if (query.ids) {
    const rows = await repository.listByIdsForUser(userId, query.ids);
    const pending = rows.filter((row) => !("inputs" in row));
    const finished = rows.filter((row): row is Generation => "inputs" in row);
    return { generations: [...pending, ...(await toViews(finished))], nextCursor: null, total: rows.length };
  }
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
  if (generation.reconcileAfter) throw conflict(GENERATION_ERRORS.settling);

  await transaction(async (tx) => {
    const removed = await repository.deleteFinishedForUser(userId, generationId, tx);

    if (!removed) throw notFound(GENERATION_ERRORS.notFound);

    if (removed.outputAssetId) await media.deleteOwnedAsset(userId, removed.outputAssetId, tx);
  });
}

async function settle(generation: Generation, status: TerminalStatus): Promise<void> {
  if (status === "succeeded") await billing.capture(generation.id);
  else await billing.release(generation.id);
}

/** Never initiate a new payment for a request abandoned between insert and reserve. */
export async function recoverInterruptedJobs(): Promise<void> {
  const jobs = await repository.claimRecovery(QUEUE.recoveryBatch);
  for (const job of jobs) {
    try {
      if (job.status === "succeeded" || job.status === "failed") {
        await settle(job, job.status);
        await repository.acknowledge(job.id);
      } else if (job.status === "queued" && !job.runAfter) {
        if (job.quote.totalMicros > 0 && (await billing.cancelIfUnfunded(job.userId, job.id))) {
          await repository.removeUnpaid(job.id);
        } else {
          await repository.markDue(job.id);
        }
      }
    } catch (error) {
      logger.error({ err: error, generationId: job.id }, "Generation recovery will retry");
    }
  }
}

async function finish(job: Generation, outcome: Parameters<typeof repository.finish>[2]) {
  return transaction(async (tx) => {
    const done = await repository.finish(job.id, job.attempts, outcome, tx);
    if (done) {
      if (outcome.outputAssetId) await media.publishOutput(outcome.outputAssetId, tx);
      if (outcome.status === "succeeded") await billing.capture(done.id, tx);
      else await billing.release(done.id, tx);
    }
    return done;
  });
}

async function succeed(job: Generation, output: OutputFile): Promise<void> {
  let asset: AssetView;
  try {
    asset = await media.registerOutput(job.userId, output);
  } catch (error) {
    // A corrupt file is terminal. Storage outages still use lease recovery.
    if (!isRecord(error) || (error.status !== 422 && error.status !== 415)) throw error;
    await fail(job, "invalid_output");
    return;
  }

  const done = await finish(job, {
    status: "succeeded",
    failureCode: null,
    outputAssetId: asset.id,
  });

  if (!done) {
    await media.deleteOwnedAsset(job.userId, asset.id);
    return;
  }

  logger.info({ generationId: done.id, status: done.status }, "Generation job finished");
}

async function fail(job: Generation, failureCode: string): Promise<void> {
  const done = await finish(job, { status: "failed", failureCode, outputAssetId: null });

  if (!done) return;

  logger.info({ generationId: done.id, status: done.status, failureCode: done.failureCode }, "Generation job finished");
}

type PreparedJob = { ok: true; job: ProviderJob } | { ok: false; code: string };

/**
 * Resolve what a provider needs from what we stored: the model's provider key
 * and a fetchable URL for every input.
 */
async function prepareJob(generation: Generation): Promise<PreparedJob> {
  const model = await catalog.getStoredModel(generation.modelId);

  // A submitted task already has the input files. Do not fail its result retrieval
  // if the user has since removed a reference from their library.
  if (generation.providerSubmitted) {
    const roles = generation.inputs.map((input) => ({ ...input, url: "" }));
    return {
      ok: true,
      job: {
        ...toProviderJob(generation, model.providerModelKey, roles),
        presets: model.presets,
        resumeTask: true,
        ...(generation.submittedAt ? { submittedAt: generation.submittedAt } : {}),
      },
    };
  }

  const inputIds = generation.inputs.map((input) => input.assetId);
  const assets = await media.getVisibleAssets(generation.userId, inputIds);
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  const inputs: ProviderInput[] = [];

  for (const input of generation.inputs) {
    const asset = byId.get(input.assetId);

    if (!asset?.url) return { ok: false, code: FAILURE_CODES.inputMissing };

    inputs.push({ assetId: input.assetId, role: input.role, url: asset.url });
  }

  return {
    ok: true,
    job: {
      ...toProviderJob(generation, model.providerModelKey, inputs),
      presets: model.presets,
      onSubmitting: async () => {
        if (!(await repository.checkpointSubmission(generation.id, generation.attempts))) {
          throw conflict(GENERATION_ERRORS.retry);
        }
      },
    },
  };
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

  return processClaimedJob(provider, job);
}
async function processClaimedJob(provider: GenerationProvider, job: Generation) {
  logger.info(
    { generationId: job.id, attempt: job.attempts, provider: provider.name, kind: job.kind },
    "Generation job started",
  );

  if (job.attempts > QUEUE.maxAttempts) {
    await fail(job, FAILURE_CODES.attemptsExhausted);
    return true;
  }

  const heartbeat = setInterval(
    () => {
      void repository.renewLease(job.id, job.attempts, QUEUE.leaseSeconds).catch((error: unknown) => {
        logger.warn({ err: error, generationId: job.id }, "Could not renew generation lease");
      });
    },
    (QUEUE.leaseSeconds * 1000) / 3,
  );
  try {
    const result = await render(provider, job);
    if (result.ok) {
      await succeed(job, result.output);
    } else if (result.retryable && job.attempts < QUEUE.maxAttempts) {
      const delay = retryDelaySeconds(job.attempts);
      if (config.queueDriver() === "pg-boss") {
        await transaction(async (tx) => {
          if (await repository.requeue(job.id, job.attempts, delay, result.code, tx)) {
            await enqueueGeneration(tx, job.id, job.settings.mode, delay);
          }
        });
      } else {
        await repository.requeue(job.id, job.attempts, delay, result.code);
      }
    } else {
      await fail(job, result.code);
    }
  } finally {
    clearInterval(heartbeat);
  }

  return true;
}

async function runRecovery(signal: AbortSignal): Promise<void> {
  let pruneAt = 0;
  while (!signal.aborted) {
    try {
      await recoverInterruptedJobs();
      if (Date.now() >= pruneAt) {
        pruneAt = Date.now() + 3600000;
        if (await claimSchedule("receipts", 3600000)) await repository.expireReceipts();
      }
    } catch (error) {
      logger.error({ err: error }, "Generation recovery sweep failed");
    }
    await sleep(QUEUE.recoveryIntervalMs, undefined, { signal }).catch(() => undefined);
  }
}

/** A single dispatcher avoids one empty database poll per free slot. */
async function runQueue(signal: AbortSignal, provider: GenerationProvider, slots: number) {
  const running = new Set<Promise<boolean>>();
  while (!signal.aborted) {
    if (running.size >= slots) {
      await Promise.race(running);
      continue;
    }
    try {
      const job = await repository.claimNext(QUEUE.leaseSeconds);
      if (job) {
        const task = processClaimedJob(provider, job)
          .catch((error: unknown) => {
            logger.error({ err: error, generationId: job.id }, "Generation interrupted; lease recovery will retry");
            return false;
          })
          .finally(() => running.delete(task));
        running.add(task);
        continue;
      }
    } catch (error) {
      logger.error({ err: error }, "Generation claim failed");
    }
    await sleep(QUEUE.idleDelayMs, undefined, { signal }).catch(() => undefined);
  }
  await Promise.all(running);
}

/** Reconcile independently so long-running renders cannot delay refunds. */
export async function runWorker(signal: AbortSignal, provider: GenerationProvider, slots: number): Promise<void> {
  logger.info({ provider: provider.name, idleDelayMs: QUEUE.idleDelayMs }, "Generation worker loop running");

  if (config.queueDriver() === "pg-boss") {
    const dispatch = consumeGenerations(signal, slots, async (id, dead) => {
      const job = await repository.claimDispatched(id, queueEnvironment(), QUEUE.leaseSeconds);
      if (!job) return;

      if (dead) {
        await fail(job, FAILURE_CODES.attemptsExhausted);
        return;
      }

      await processClaimedJob(provider, job);
    });
    await Promise.all([dispatch, runRecovery(signal)]);
    return;
  }

  await Promise.all([runQueue(signal, provider, slots), runRecovery(signal)]);
}
