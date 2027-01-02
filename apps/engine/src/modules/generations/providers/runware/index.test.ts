import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProviderJob } from "../types";
import { RUNWARE_PROVIDER } from "./constants";
import { createRunwareProvider } from "./index";

vi.mock("@/infra/logger", () => ({ logger: { warn: vi.fn() } }));
vi.mock("node:timers/promises", () => ({ setTimeout: vi.fn() }));

const taskUUID = "01597e6b-03f2-40bb-91e3-1f78cf427c86";
const job: ProviderJob = {
  generationId: taskUUID,
  modelId: "model",
  providerModelKey: "google:4@3",
  presets: [{ resolution: "2K", aspectRatio: "1:1", width: 2048, height: 2048 }],
  prompt: "a lighthouse at dusk",
  settings: { mode: "image", resolution: "2K", aspectRatio: "1:1", durationSeconds: null, audio: false, task: null },
  inputs: [],
};
const inference = expect.objectContaining({ taskType: "imageInference", taskUUID });
const poll = { taskType: "getResponse", taskUUID };
const completed = { taskUUID, status: "success", imageURL: "https://media.test/output.png" };
const retryable = { ok: false, code: "provider_error", retryable: true };
const provider = createRunwareProvider(() => "test-key");
const fetchMock = vi.fn<typeof fetch>();

function requests() {
  return fetchMock.mock.calls
    .filter(([url]) => url === RUNWARE_PROVIDER.apiUrl)
    .map(([, init]) => JSON.parse(String(init?.body)));
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock.mockReset());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Runware submission and recovery", () => {
  it("reports provider cost in microdollars independently of file retrieval", async () => {
    const onCost = vi.fn();
    fetchMock
      .mockResolvedValueOnce(Response.json({ data: [{ ...completed, cost: 0.123456 }] }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }));
    await provider.run({ ...job, onCost });
    expect(onCost).toHaveBeenCalledWith(123456);
    expect(requests()[0][0].includeCost).toBe(true);
  });

  it.each(["PNG", "JPG", "WEBP"] as const)(
    "stores the exact %s bytes returned by Real-ESRGAN",
    async (outputFormat) => {
      const bytes = new Uint8Array([1, 0, 255, 17]);
      fetchMock.mockResolvedValueOnce(Response.json({ data: [completed] })).mockResolvedValueOnce(new Response(bytes));
      const result = await provider.run({
        ...job,
        providerModelKey: "runware:504@1",
        prompt: null,
        settings: { ...job.settings, task: "upscale", resolution: "4x", aspectRatio: "Original", outputFormat },
        inputs: [{ assetId: "source", role: "reference_image", url: "https://media.test/input.png" }],
      });
      expect(requests()).toEqual([[expect.objectContaining({ upscaleFactor: 4, outputFormat })]]);
      expect(result).toMatchObject({ ok: true, output: { body: Buffer.from(bytes) } });
    },
  );

  it("awaits the checkpoint before sending inference and polls with the generation ID", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ data: [{ taskUUID }] }))
      .mockResolvedValueOnce(Response.json({ data: [completed] }))
      .mockResolvedValueOnce(new Response("image", { headers: { "content-type": "image/png" } }));
    const onSubmitting = vi.fn(async () => {
      await Promise.resolve();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    await expect(provider.run({ ...job, onSubmitting })).resolves.toMatchObject({
      ok: true,
      output: { body: Buffer.from("image"), width: 2048, height: 2048 },
    });
    expect(onSubmitting).toHaveBeenCalledOnce();
    expect(requests()).toEqual([[inference], [poll]]);
    expect(fetchMock).toHaveBeenLastCalledWith(completed.imageURL, expect.anything());
  });

  it("returns model validation errors without checkpointing or submitting", async () => {
    const onSubmitting = vi.fn<() => Promise<void>>();
    await expect(provider.run({ ...job, prompt: "x", onSubmitting })).resolves.toEqual({
      ok: false,
      code: "unsupported_settings",
      retryable: false,
    });
    expect(onSubmitting).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not submit if the checkpoint fails", async () => {
    const onSubmitting = vi.fn<() => Promise<void>>().mockRejectedValue(new Error("lost lease"));
    await expect(provider.run({ ...job, onSubmitting })).resolves.toEqual(retryable);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("only polls after an ambiguous submission, including when the task is still processing", async () => {
    let resumeTask = false;
    const onSubmitting = vi.fn(async () => {
      resumeTask = true;
    });
    fetchMock
      .mockRejectedValueOnce(new TypeError("connection reset"))
      .mockResolvedValueOnce(Response.json({ data: [{ taskUUID, status: "processing" }] }))
      .mockResolvedValueOnce(Response.json({ data: [completed] }))
      .mockResolvedValueOnce(new Response("image", { headers: { "content-type": "image/png" } }));

    await expect(provider.run({ ...job, resumeTask, onSubmitting })).resolves.toEqual(retryable);
    await expect(provider.run({ ...job, resumeTask, onSubmitting })).resolves.toMatchObject({ ok: true });
    expect(onSubmitting).toHaveBeenCalledOnce();
    expect(requests()).toEqual([[inference], [poll], [poll]]);
  });

  it("resumes directly after a worker restart without rebuilding the model request", async () => {
    const onSubmitting = vi.fn<() => Promise<void>>();
    fetchMock
      .mockResolvedValueOnce(Response.json({ data: [completed] }))
      .mockResolvedValueOnce(new Response("image", { headers: { "content-type": "image/png" } }));

    await expect(provider.run({ ...job, resumeTask: true, prompt: null, onSubmitting })).resolves.toMatchObject({
      ok: true,
    });
    expect(onSubmitting).not.toHaveBeenCalled();
    expect(requests()).toEqual([[poll]]);
  });

  it("keeps the checkpoint after rate limiting even if the task never reached Runware", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ errors: [{ code: "rate_limit" }] }, { status: 429 }))
      .mockResolvedValueOnce(Response.json({ data: [] }));

    await expect(provider.run(job)).resolves.toEqual({ ...retryable, code: "rate_limit" });
    await expect(provider.run({ ...job, resumeTask: true })).resolves.toEqual(retryable);
    expect(requests()).toEqual([[inference], [poll]]);
  });

  it.each([
    [new DOMException("timed out", "TimeoutError"), "provider_timeout"],
    [new TypeError("connection reset"), "provider_error"],
  ])("classifies a rejected download (%s) for recovery", async (error, code) => {
    fetchMock.mockResolvedValueOnce(Response.json({ data: [completed] })).mockRejectedValueOnce(error);
    await expect(provider.run({ ...job, resumeTask: true })).resolves.toEqual({ ...retryable, code });
    expect(requests()).toEqual([[poll]]);
  });

  it.each([429, 503, 204])("retrieves a fresh output URL after download HTTP %i", async (status) => {
    const refreshed = { ...completed, imageURL: "https://media.test/refreshed.png" };
    fetchMock
      .mockResolvedValueOnce(Response.json({ data: [completed] }))
      .mockResolvedValueOnce(new Response(null, { status }))
      .mockResolvedValueOnce(Response.json({ data: [refreshed] }))
      .mockResolvedValueOnce(new Response("image", { headers: { "content-type": "image/png" } }));

    await expect(provider.run(job)).resolves.toEqual(retryable);
    await expect(provider.run({ ...job, resumeTask: true })).resolves.toMatchObject({ ok: true });
    expect(requests()).toEqual([[inference], [poll]]);
    expect(fetchMock).toHaveBeenLastCalledWith(refreshed.imageURL, expect.anything());
  });

  it.each([
    ["absent data", {}],
    ["empty results", { data: [] }],
    ["non-array data", { data: completed }],
    ["null result", { data: [null] }],
    ["missing task ID", { data: [{ imageURL: completed.imageURL }] }],
    ["another task", { data: [{ ...completed, taskUUID: "other" }] }],
    ["missing URL", { data: [{ taskUUID, status: "success" }] }],
    ["invalid URL", { data: [{ ...completed, imageURL: "invalid" }] }],
  ])("retries %s without downloading or resubmitting", async (_, payload) => {
    fetchMock.mockResolvedValueOnce(Response.json(payload));
    await expect(provider.run({ ...job, resumeTask: true })).resolves.toEqual(retryable);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(requests()).toEqual([[poll]]);
  });

  it.each([true, false])("preserves retryable=%s on a failed poll result", async (canRetry) => {
    const error = { code: "task_error", retryable: canRetry };
    fetchMock.mockResolvedValueOnce(Response.json({ data: [{ ...completed, status: "error", error }] }));
    await expect(provider.run({ ...job, resumeTask: true })).resolves.toEqual({ ok: false, ...error });
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
