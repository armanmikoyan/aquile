import { setTimeout as sleep } from "node:timers/promises";
import { billing } from "@/modules/billing";
import { scheduleMaintenance, startQueue, stopQueue } from "@/infra/queue";
import { connectInfra, disconnectInfra } from "@/infra";
import { heartbeat } from "@/infra/database/schedule";
import { config } from "@/infra/config";
import { logger } from "@/infra/logger";
import { catalog } from "@/modules/catalog";
import { fake } from "@/modules/fake";
import { generations, runwareProvider } from "@/modules/generations";
import { media } from "@/modules/media";

const provider = config.generationProvider() === "runware" ? runwareProvider : fake.provider;

async function registerMaintenance(signal: AbortSignal) {
  await scheduleMaintenance("generation-recovery", "* * * * *", generations.recoverInterruptedJobs);
  await scheduleMaintenance("checkout-recovery", "* * * * *", () => billing.recoverCheckouts(signal));
  await scheduleMaintenance("receipt-cleanup", "10 * * * *", generations.expireReceipts);
  await scheduleMaintenance("ledger-audit", "20 0 * * *", billing.auditLedger);
  await scheduleMaintenance("upload-cleanup", "*/15 * * * *", async () => {
    const removed = await media.sweepAbandonedUploads();
    if (removed) logger.info({ removed }, "Removed abandoned uploads");
  });

  if (config.isProduction()) {
    await scheduleMaintenance("catalog-sync", "0 */6 * * *", async () => {
      const models = await catalog.syncAllProviders();
      logger.info({ models: models.length }, "Catalog sync done");
    });
  }
}

async function reportHealth(signal: AbortSignal) {
  while (!signal.aborted) {
    try {
      await heartbeat(config.deployment());
    } catch (error) {
      logger.error({ err: error }, "Worker heartbeat failed");
    }
    await sleep(15000, undefined, { signal }).catch(() => undefined);
  }
}

async function startWorker(): Promise<void> {
  if (provider === runwareProvider) config.runwareApiKey();
  const slots = config.generationConcurrency();
  logger.info("Worker process starting");
  await connectInfra();

  const controller = new AbortController();
  const shutdown = (signal: NodeJS.Signals) => {
    logger.info({ signal }, "Worker shutdown requested");
    controller.abort();
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  try {
    await startQueue(true);
    await registerMaintenance(controller.signal);
    await Promise.all([reportHealth(controller.signal), generations.runWorker(controller.signal, provider, slots)]);
  } finally {
    controller.abort();
    try {
      await stopQueue();
    } finally {
      await disconnectInfra();
    }
    logger.info("Worker process stopped");
  }
}

await startWorker();
