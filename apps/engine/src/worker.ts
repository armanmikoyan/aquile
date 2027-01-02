import { setTimeout as sleep } from "node:timers/promises";
import { billing } from "@/modules/billing";
import { startQueue, stopQueue } from "@/infra/queue";
import { connectInfra, disconnectInfra } from "@/infra";
import { claimSchedule, heartbeat } from "@/infra/database/schedule";
import { config } from "@/infra/config";
import { logger } from "@/infra/logger";
import { catalog } from "@/modules/catalog";
import { fake } from "@/modules/fake";
import { generations, runwareProvider } from "@/modules/generations";
import { media } from "@/modules/media";

interface WorkerJob {
  name: string;
  start: (signal: AbortSignal) => void | Promise<void>;
}

async function syncCatalog(): Promise<void> {
  try {
    if (!(await claimSchedule("catalog", config.catalogSyncIntervalMs()))) return;
    const models = await catalog.syncAllProviders();
    logger.info({ models: models.length }, "Catalog sync done");
  } catch (error) {
    logger.error({ err: error }, "Catalog sync failed");
  }
}

function startCatalogSync(signal: AbortSignal): void {
  void syncCatalog();
  const timer = setInterval(() => void syncCatalog(), Math.min(60000, config.catalogSyncIntervalMs()));
  signal.addEventListener("abort", () => clearInterval(timer), { once: true });
}

// A production startup error is preferable to charging for placeholder media.
const provider = config.generationProvider() === "runware" ? runwareProvider : fake.provider;

const generationSlots = config.generationConcurrency();

function repeat(name: string, intervalMs: number, task: (signal: AbortSignal) => Promise<void>): WorkerJob {
  return {
    name,
    async start(signal) {
      while (!signal.aborted) {
        try {
          await task(signal);
        } catch (error) {
          logger.error({ err: error, name }, "Worker maintenance failed");
        }
        await sleep(intervalMs, undefined, { signal }).catch(() => undefined);
      }
    },
  };
}

const jobs: WorkerJob[] = [
  repeat("heartbeat", 15000, () => heartbeat(config.deployment())),
  repeat("checkout-recovery", 60000, billing.recoverCheckouts),
  { name: "upload-sweeper", start: media.runUploadSweeper },
  ...(config.isProduction() ? [{ name: "catalog-sync", start: startCatalogSync }] : []),
  {
    name: "generations",
    start: (signal) => generations.runWorker(signal, provider, generationSlots),
  },
];

async function startWorker(): Promise<void> {
  if (provider === runwareProvider) config.runwareApiKey();
  logger.info("Worker process starting");
  await connectInfra();
  await startQueue(true);

  const controller = new AbortController();
  const shutdown = (signal: NodeJS.Signals) => {
    logger.info({ signal }, "Worker shutdown requested");
    controller.abort();
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  logger.info({ jobs: jobs.map((job) => job.name), provider: provider.name }, "Worker bootstrapped");

  try {
    await Promise.all(jobs.map((job) => job.start(controller.signal)));
  } finally {
    controller.abort();
    await stopQueue();
    await disconnectInfra();
    logger.info("Worker process stopped");
  }
}

await startWorker();
