import { createRunwareProvider, type GenerationProvider, type ProviderJob } from "@/modules/generations";
import type { OutputFile } from "@/modules/media";
import { FAKE_PROVIDER } from "./constants";
import { renderFakeOutput } from "./render";
import { asksToFail } from "./utils";

const localKey = "local";
const apiUrl = "https://api.runware.ai/v1";

function hasMarker(job: ProviderJob, marker: string) {
  return job.prompt?.toLowerCase().includes("[" + marker + "]");
}

type OutputMetadata = Omit<OutputFile, "body" | "contentType">;
type ReportMetadata = (metadata: OutputMetadata) => void;

async function download(job: ProviderJob, reportMetadata?: ReportMetadata) {
  if (hasMarker(job, "invalid-output")) {
    return new Response("<html>Invalid output</html>", { headers: { "content-type": "text/html" } });
  }

  if (hasMarker(job, "expired-url") && !job.resumeTask) {
    return new Response(null, { status: 403 });
  }

  const { body, contentType, ...metadata } = await renderFakeOutput(job);
  reportMetadata?.(metadata);

  return new Response(new Uint8Array(body), { headers: { "content-type": contentType } });
}

function rejectTask(job: ProviderJob, status: number, code: string) {
  const errors = [{ code, taskUUID: job.generationId }];
  const headers = status === 429 ? { "retry-after": "2" } : undefined;

  return Response.json({ data: [], errors }, { status, headers });
}

function poll(job: ProviderJob, readyAt: number, url: string) {
  if (!job.resumeTask) {
    if (hasMarker(job, "timeout")) throw new DOMException("Timed out", "TimeoutError");
    if (hasMarker(job, "rate-limit")) return rejectTask(job, 429, "rate_limit");
    if (hasMarker(job, "retry")) return rejectTask(job, 503, "provider_error");
  }

  const row = { taskUUID: job.generationId, taskType: "getResponse" };

  if (Date.now() < readyAt) {
    return Response.json({ data: [{ ...row, status: "processing" }] });
  }

  if (asksToFail(job.prompt)) {
    const error = { code: FAKE_PROVIDER.failureCode, retryable: false };
    return Response.json({ data: [{ ...row, status: "failed", error }] });
  }

  const outputField = job.settings.mode + "URL";
  return Response.json({ data: [{ ...row, status: "success", [outputField]: url }] });
}

/** Replace only HTTP. The production adapter still builds tasks, polls and parses responses. */
export function createFakeTransport(job: ProviderJob, reportMetadata?: ReportMetadata): typeof fetch {
  const delay = hasMarker(job, "slow") ? 30_000 : FAKE_PROVIDER.renderDelayMs;
  // A restarted worker retrieves the original task without restarting its clock.
  const startedAt = job.resumeTask && job.submittedAt ? Date.parse(job.submittedAt) : Date.now();
  let readyAt = job.resumeTask ? startedAt + delay : null;
  let acceptedBody: string | undefined;
  const url = "https://output.invalid/" + job.generationId;

  return async (input, init) => {
    if (input === url && (init?.method ?? "GET") === "GET") {
      if (readyAt === null || Date.now() < readyAt || asksToFail(job.prompt)) {
        return new Response(null, { status: 404 });
      }
      return download(job, reportMetadata);
    }

    if (input !== apiUrl || init?.method !== "POST") {
      throw new Error("Unexpected local provider request");
    }

    const headers = new Headers(init.headers);
    if (headers.get("authorization") !== "Bearer " + localKey || hasMarker(job, "unauthorized")) {
      return rejectTask(job, 401, "unauthorized");
    }

    if (headers.get("content-type")?.split(";")[0] !== "application/json") {
      return rejectTask(job, 415, "invalid_content_type");
    }

    let tasks: unknown;
    try {
      tasks = JSON.parse(String(init.body));
    } catch {
      return rejectTask(job, 400, "invalid_task");
    }

    if (!Array.isArray(tasks) || tasks.length !== 1 || tasks[0]?.taskUUID !== job.generationId) {
      return rejectTask(job, 400, "invalid_task");
    }

    const [task] = tasks;
    if (task.taskType === "getResponse") {
      if (readyAt === null) return rejectTask(job, 404, "task_not_found");
      return poll(job, readyAt, url);
    }

    const expectedType = job.settings.task === "upscale" ? "upscale" : job.settings.mode + "Inference";
    if (task.taskType !== expectedType || task.model !== job.providerModelKey || task.deliveryMethod !== "async") {
      return rejectTask(job, 400, "invalid_task");
    }

    if (acceptedBody !== undefined && acceptedBody !== init.body) {
      return rejectTask(job, 400, "task_conflict");
    }
    acceptedBody = String(init.body);
    readyAt ??= Date.now() + delay;

    if (hasMarker(job, "lost-response")) {
      throw new TypeError("Connection closed after acceptance");
    }

    const accepted = { taskUUID: job.generationId, taskType: expectedType, status: "processing" };
    return Response.json({ data: [accepted] });
  };
}

export const fakeProvider: GenerationProvider = {
  name: FAKE_PROVIDER.name,
  async run(job) {
    // The local encoder may cap large files or substitute a smaller bundled clip.
    let metadata: OutputMetadata = {};
    const send = createFakeTransport(job, (rendered) => {
      metadata = rendered;
    });

    const adapter = createRunwareProvider(() => localKey, send);
    const result = await adapter.run(job);
    if (!result.ok) return result;

    return { ok: true, output: { ...result.output, ...metadata } };
  },
};
