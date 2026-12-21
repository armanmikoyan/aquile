import { connectInfra, disconnectInfra } from "@/infra";
import { claimSchedule } from "@/infra/database/schedule";
import { config } from "@/infra/config";
import { logger } from "@/infra/logger";
import { catalog } from "@/modules/catalog";
import { fake } from "@/modules/fake";
import { generations, runwareProvider } from "@/modules/generations";
import { media } from "@/modules/media";
import { notifications } from "@/modules/notifications";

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
const provider = config.isProduction() || process.env.RUNWARE_API_KEY ? runwareProvider : fake.provider;

const jobs: WorkerJob[] = [
  {
    name: "notifications",
    start: (signal) => {
      const stop = notifications.listen();
      signal.addEventListener("abort", stop, { once: true });
    },
  },
  { name: "upload-sweeper", start: media.runUploadSweeper },
  { name: "catalog-sync", start: startCatalogSync },
  {
    name: "generations",
    start: (signal) => generations.runWorker(signal, provider),
  },
];

async function startWorker(): Promise<void> {
  if (config.isProduction()) config.runwareApiKey();
  logger.info("Worker process starting");
  await connectInfra();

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
    await disconnectInfra();
    logger.info("Worker process stopped");
  }
}

await startWorker();
