import { startQueue, stopQueue } from "@/infra/queue";
import { createApp } from "./app";
import { connectInfra, disconnectInfra } from "@/infra";
import { config } from "@/infra/config";
import { logger } from "@/infra/logger";

async function startServer(): Promise<void> {
  config.paddleEnvironment();
  await connectInfra();
  await startQueue(false);
  const app = createApp();
  const port = config.port();
  const server = app.listen(port, () => {
    logger.info(`Engine API listening on http://localhost:${port}`);
  });

  const shutdown = (signal: NodeJS.Signals) => {
    logger.info({ signal }, "Engine API shutdown requested");

    server.close(() => {
      void stopQueue().finally(disconnectInfra);
      logger.info("Engine API stopped");
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

await startServer();
