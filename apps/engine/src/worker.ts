import { connectInfra, disconnectInfra } from "@/infra";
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
    const models = await catalog.syncAllProviders();
    logger.info({ models: models.length }, "Catalog sync done");
  } catch (error) {
    logger.error({ err: error }, "Catalog sync failed");
  }
}

function startCatalogSync(signal: AbortSignal): void {
  if (!process.env.RUNWARE_API_KEY) {
    logger.info("Catalog sync disabled: RUNWARE_API_KEY is not configured");
    return;
  }

  void syncCatalog();
  const timer = setInterval(() => void syncCatalog(), config.catalogSyncIntervalMs());
  signal.addEventListener("abort", () => clearInterval(timer), { once: true });
}

const provider = process.env.RUNWARE_API_KEY ? runwareProvider : fake.provider;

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
