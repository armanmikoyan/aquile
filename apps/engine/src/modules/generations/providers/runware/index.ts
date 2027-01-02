import { extractSoundEffects } from "./sound-effects";
import { setTimeout as sleep } from "node:timers/promises";
import { config } from "@/infra/config";
import { logger } from "@/infra/logger";
import type { GenerationProvider, ProviderJob, ProviderResult } from "../types";
import { type RunwareApiErrorShape, RunwareError, runwareRequest, type RunwareTaskResult } from "./client";
import { RUNWARE_PROVIDER } from "./constants";
import { readOutput } from "./download";
import { buildRunwareTask, outputUrl, toOutputFile } from "./utils";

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

async function downloadOutput(job: ProviderJob, url: string, send: typeof fetch): Promise<ProviderResult> {
  let response: Response;

  try {
    response = await send(url, { signal: AbortSignal.timeout(RUNWARE_PROVIDER.downloadTimeoutMs) });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";
    return { ok: false, code: timedOut ? "provider_timeout" : "provider_error", retryable: true };
  }

  if (!response.ok) {
    await response.body?.cancel();
    return {
      ok: false,
      code: "provider_error",
      retryable:
        response.status === 403 || response.status === 408 || response.status === 429 || response.status >= 500,
    };
  }

  const type = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (type && type !== "application/octet-stream" && !type.startsWith(job.settings.mode + "/")) {
    await response.body?.cancel();
    return { ok: false, code: "provider_error", retryable: false };
  }

  const mode = job.settings.mode;
  if (mode !== "image" && mode !== "video" && mode !== "audio") {
    await response.body?.cancel();
    return { ok: false, code: "provider_error", retryable: false };
  }

  const extractAudio = job.settings.task === "video_to_audio";
  const body = await readOutput(response, RUNWARE_PROVIDER.maxOutputBytes[extractAudio ? "video" : mode]);
  if (body === null) {
    return { ok: false, code: "provider_error", retryable: false };
  }

  if (body.length === 0) return { ok: false, code: "provider_error", retryable: true };

  const output = extractAudio ? await extractSoundEffects(body, job.settings.resolution) : body;
  return { ok: true, output: toOutputFile(job, response, output) };
}

async function pollTask(
  apiKey: string,
  taskId: string,
  send: typeof fetch,
  submitted?: RunwareTaskResult[],
): Promise<RunwareTaskResult> {
  const query = { taskType: "getResponse", taskUUID: taskId };
  let rows = submitted ?? (await runwareRequest(apiKey, [query], send));
  let delay: number = RUNWARE_PROVIDER.poll.initialMs;
  const deadline = Date.now() + RUNWARE_PROVIDER.poll.maxWaitMs;

  while (true) {
    const current = Array.isArray(rows) && rows.find((row) => row?.taskUUID === taskId);
    if (!current) {
      throw new RunwareError("provider_error", "Runware did not return the requested task.", true);
    }

    const error: RunwareApiErrorShape | undefined = current.error;
    if (current.status === "error" || current.status === "failed" || error) {
      throw new RunwareError(
        error?.code ?? "provider_error",
        error?.message ?? "Runware task failed.",
        error?.retryable === true,
      );
    }
    if (isSuccess(current)) return current;

    if (Date.now() >= deadline) {
      throw new RunwareError("provider_timeout", "Runware task did not finish in time.", true);
    }

    await sleep(Math.min(delay, Math.max(0, deadline - Date.now())));
    delay = Math.min(Math.round(delay * 1.5), RUNWARE_PROVIDER.poll.maxMs);

    rows = await runwareRequest(apiKey, [query], send);
  }
}

async function runTask(apiKey: string, job: ProviderJob, send: typeof fetch): Promise<ProviderResult> {
  try {
    let submitted: RunwareTaskResult[] | undefined;
    if (!job.resumeTask) {
      const task = buildRunwareTask(job, job.generationId);
      // A lost response can still mean a paid task. Checkpoint before the first byte is sent.
      await job.onSubmitting?.();
      submitted = await runwareRequest(apiKey, [task], send);
    }

    const finished = await pollTask(apiKey, job.generationId, send, submitted);
    if (typeof finished.cost === "number" && finished.cost >= 0) {
      const micros = Math.round(finished.cost * 1_000_000);
      if (Number.isSafeInteger(micros)) job.onCost?.(micros);
    }
    const url =
      job.settings.task === "video_to_audio"
        ? (outputUrl(finished, "video") ?? outputUrl(finished, "audio"))
        : outputUrl(finished, job.settings.mode);

    if (!url || !/^https?:\/\//i.test(url) || !URL.canParse(url)) {
      return { ok: false, code: "provider_error", retryable: true };
    }

    return await downloadOutput(job, url, send);
  } catch (error) {
    if (error instanceof RunwareError) {
      logger.warn(
        {
          generationId: job.generationId,
          provider: RUNWARE_PROVIDER.name,
          code: error.code,
          retryable: error.retryable,
          parameter: error.details?.parameter,
        },
        "Runware generation failed",
      );

      return { ok: false, code: errorCode(error), retryable: error.retryable };
    }

    logger.warn({ err: error, generationId: job.generationId, provider: RUNWARE_PROVIDER.name }, "Runware run failed");

    return { ok: false, code: "provider_error", retryable: true };
  }
}

export function createRunwareProvider(
  getApiKey: () => string = config.runwareApiKey,
  send?: typeof fetch,
): GenerationProvider {
  return {
    name: RUNWARE_PROVIDER.name,
    run: (job) => runTask(getApiKey(), job, send ?? fetch),
  };
}

export const runwareProvider = createRunwareProvider();

export { retryAfterMs as runwareRetryDelayMs };
