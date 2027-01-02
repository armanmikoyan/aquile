import type { PgBoss } from "pg-boss";
import { config } from "@/infra/config";
import type { Transaction } from "@/infra/database/types";
import { logger } from "@/infra/logger";

const modes = ["image", "video", "audio"] as const;
const deadLetter = "generation-dead";
type Message = { generationId: string };

let queue: PgBoss | undefined;

export function queueEnvironment() {
  return config.deployment();
}

export async function startQueue(worker: boolean) {
  const { PgBoss } = await import("pg-boss");
  const boss = new PgBoss({
    connectionString: config.databaseUrl(),
    schema: "aquile_" + queueEnvironment(),
    max: 3,
    supervise: worker,
    schedule: worker,
  });

  boss.on("error", (error) => logger.error({ err: error }, "Queue error"));

  try {
    await boss.start();
    await boss.createQueue(deadLetter);

    for (const mode of modes) {
      await boss.createQueue("generation-" + mode, {
        retryLimit: 6,
        retryDelay: 30,
        retryBackoff: true,
        expireInSeconds: 900,
        retentionSeconds: 14 * 86400,
        deleteAfterSeconds: 7 * 86400,
        deadLetter,
      });
    }

    queue = boss;
    return boss;
  } catch (error) {
    await boss.stop();
    throw error;
  }
}

function activeQueue() {
  if (!queue) throw new Error("Generation queue has not started");
  return queue;
}

export async function enqueueGeneration(tx: Transaction, generationId: string, mode: string, delaySeconds = 0) {
  if (!modes.some((candidate) => candidate === mode)) {
    throw new Error("Unsupported queue mode");
  }

  // Use the caller's open transaction so a rollback also removes the queue job.
  const jobId = await activeQueue().send(
    "generation-" + mode,
    { generationId },
    {
      db: {
        async executeSql(text, values) {
          return { rows: await tx.query(text, values) };
        },
      },
      ...(delaySeconds ? { startAfter: delaySeconds } : {}),
    },
  );

  if (!jobId) throw new Error("Generation was not enqueued");
  return jobId;
}

export async function consumeGenerations(
  signal: AbortSignal,
  slots: number,
  processJob: (id: string, dead: boolean) => Promise<void>,
) {
  const boss = activeQueue();
  const names = [...modes.map((mode) => "generation-" + mode), deadLetter];
  let nextQueue = 0;

  // Fairly rotate queues and share one concurrency budget across all modes.
  async function runSlot() {
    while (!signal.aborted) {
      const name = names[nextQueue];
      nextQueue = (nextQueue + 1) % names.length;
      try {
        const [message] = await boss.fetch<Message>(name);
        if (message) {
          try {
            await processJob(message.data.generationId, name === deadLetter);
            await boss.complete(name, message.id);
          } catch (error) {
            logger.error({ err: error, queueJobId: message.id }, "Generation dispatch failed");
            await boss.fail(name, message.id, { message: "Generation dispatch failed" });
          }
          continue;
        }
      } catch (error) {
        logger.error({ err: error, queue: name }, "Could not poll generation queue");
      }

      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  await Promise.all(Array.from({ length: slots }, runSlot));
}

export async function stopQueue() {
  const boss = queue;
  queue = undefined;
  await boss?.stop();
}

/** Exclusive queues prevent overlapping sweeps across worker replicas. */
export async function scheduleMaintenance(name: string, cron: string, run: () => Promise<void>) {
  const boss = activeQueue();
  await boss.createQueue(name, {
    policy: "exclusive",
    retryLimit: 3,
    retryDelay: 30,
    retryBackoff: true,
    expireInSeconds: 1800,
    deleteAfterSeconds: 7 * 86400,
  });
  await boss.schedule(name, cron, null, { tz: "UTC" });
  await boss.work(name, async () => {
    try {
      await run();
    } catch (error) {
      logger.error({ err: error, name }, "Worker maintenance failed");
      throw error;
    }
  });
}
