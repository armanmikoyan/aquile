import { setTimeout as sleep } from "node:timers/promises";
import { config } from "@/infra/config";
import { logger } from "@/infra/logger";
import type { GenerationProvider, ProviderJob, ProviderResult } from "../types";
import { RunwareError, runwareRequest, type RunwareTaskResult } from "./client";
import { RUNWARE_PROVIDER } from "./constants";
import { buildRunwareTask, newTaskUUID, outputUrl, toOutputFile } from "./utils";

function errorCode(error: RunwareError): string {
  return error.code || "provider_error";
}

function isSuccess(task: RunwareTaskResult): boolean {
  return (
    task.status === "success" ||
    Boolean(outputUrl(task, "image") ?? outputUrl(task, "video") ?? outputUrl(task, "audio"))
  );
}

function retryAfterMs(error: RunwareError, fallback: number): number {
  return error.retryAfter !== null ? error.retryAfter * 1000 : fallback;
}

async function downloadOutput(job: ProviderJob, url: string): Promise<ProviderResult> {
  let response: Response;

  try {
    response = await fetch(url, { signal: AbortSignal.timeout(RUNWARE_PROVIDER.downloadTimeoutMs) });
  } catch {
    return { ok: false, code: "provider_timeout", retryable: true };
  }

  if (!response.ok) {
    return {
      ok: false,
      code: "provider_error",
      retryable: response.status === 429 || response.status >= 500,
    };
  }

  const body = Buffer.from(await response.arrayBuffer());

  if (body.length === 0) return { ok: false, code: "provider_error", retryable: true };

  return { ok: true, output: toOutputFile(job, response, body) };
}

async function pollTask(
  apiKey: string,
  job: ProviderJob,
  taskId: string,
  initial: RunwareTaskResult | null,
): Promise<RunwareTaskResult> {
  let current = initial;
  let delay: number = RUNWARE_PROVIDER.poll.initialMs;
  const deadline = Date.now() + RUNWARE_PROVIDER.poll.maxWaitMs;

  while (true) {
    if (current) {
      if (isSuccess(current)) return current;
      if (current.status === "error" || current.error) {
        throw new RunwareError(
          current.error?.code ?? "provider_error",
          current.error?.message ?? "Runware task failed.",
          true,
        );
      }
    }

    if (Date.now() >= deadline) {
      throw new RunwareError("provider_timeout", "Runware task did not finish in time.", true);
    }

    await sleep(Math.min(delay, Math.max(0, deadline - Date.now())));
    delay = Math.min(Math.round(delay * 1.5), RUNWARE_PROVIDER.poll.maxMs);

    const rows = await runwareRequest<RunwareTaskResult>(apiKey, [{ taskType: "getResponse", taskUUID: taskId }]);

    current = rows.find((row) => row.taskUUID === taskId) ?? rows[0] ?? null;
  }
}

async function runTask(apiKey: string, job: ProviderJob): Promise<ProviderResult> {
  const taskId = newTaskUUID();
  const task = buildRunwareTask(job, taskId);

  try {
    const submitted = await runwareRequest(apiKey, [task]);
    const initial = submitted.find((row) => row.taskUUID === taskId) ?? submitted[0] ?? null;
    const finished = await pollTask(apiKey, job, taskId, initial);
    const url = outputUrl(finished, job.settings.mode);

    if (!url) return { ok: false, code: "provider_error", retryable: true };

    return await downloadOutput(job, url);
  } catch (error) {
    if (error instanceof RunwareError) {
      logger.warn(
        {
          generationId: job.generationId,
          provider: RUNWARE_PROVIDER.name,
          code: error.code,
          retryable: error.retryable,
          details: error.details,
        },
        "Runware generation failed",
      );

      return { ok: false, code: errorCode(error), retryable: error.retryable };
    }

    logger.warn({ err: error, generationId: job.generationId, provider: RUNWARE_PROVIDER.name }, "Runware run failed");

    return { ok: false, code: "provider_error", retryable: true };
  }
}

export function createRunwareProvider(getApiKey: () => string = config.runwareApiKey): GenerationProvider {
  return {
    name: RUNWARE_PROVIDER.name,
    run: (job) => runTask(getApiKey(), job),
  };
}

export const runwareProvider = createRunwareProvider();

export { retryAfterMs as runwareRetryDelayMs };
