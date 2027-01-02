import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProviderJob } from "@/modules/generations";
import { createFakeTransport, fakeProvider } from "./index";
import { FAKE_PROVIDER } from "./constants";

vi.mock("node:timers/promises", () => ({
  setTimeout: (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
}));

const videoMock = vi.hoisted(() => ({ renderGradientVideo: vi.fn() }));

vi.mock("./video", () => ({ renderGradientVideo: videoMock.renderGradientVideo }));

const job: ProviderJob = {
  generationId: "99999999-9999-4999-8999-999999999999",
  modelId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  providerModelKey: "vendor:model@1",
  presets: [
    { resolution: "1024", aspectRatio: "1:1", width: 1024, height: 1024 },
    { resolution: "480p", aspectRatio: "16:9", width: 854, height: 480 },
  ],
  prompt: "a lighthouse",
  settings: { mode: "image", resolution: "1024", aspectRatio: "1:1", durationSeconds: null, audio: false, task: null },
  inputs: [],
};

async function run(overrides: Partial<ProviderJob> = {}) {
  const result = fakeProvider.run({ ...job, ...overrides });
  await vi.runAllTimersAsync();
  return result;
}

describe("fake provider", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("simulates submission, polls and download without a key or network access", async () => {
    const network = vi.fn().mockRejectedValue(new Error("Unexpected provider traffic"));
    vi.stubGlobal("fetch", network);
    vi.stubEnv("RUNWARE_API_KEY", undefined);
    const result = await run();
    expect(result.ok).toBe(true);
    expect(network).not.toHaveBeenCalled();
  });

  it("returns identical image bytes when a completed task is retrieved again", async () => {
    const first = await run();
    const resumed = await run({ resumeTask: true });

    if (!first.ok || !resumed.ok) throw new Error("Expected both downloads to succeed");
    expect(first.output.body.equals(resumed.output.body)).toBe(true);
  });

  it("renders a real PNG sized from the job", async () => {
    const result = await run();

    expect(result.ok && result.output.contentType).toBe("image/png");
    if (!result.ok) return;

    expect(result.output.body.subarray(1, 4).toString()).toBe("PNG");
    expect(result.output.body.readUInt32BE(16)).toBe(1024);
    expect(result.output.body.readUInt32BE(20)).toBe(1024);
    expect(result.output).toMatchObject({ width: 1024, height: 1024, durationMs: null });
  });

  it("reports the fallback clip dimensions instead of the requested preset", async () => {
    videoMock.renderGradientVideo.mockResolvedValueOnce({
      body: Buffer.from("fallback"),
      width: 160,
      height: 90,
      durationMs: 1000,
    });
    const settings = { ...job.settings, mode: "video", resolution: "480p", aspectRatio: "16:9", durationSeconds: 5 };

    expect(await run({ settings })).toMatchObject({
      ok: true,
      output: { width: 160, height: 90, durationMs: 1000 },
    });
  });

  it("renders a gradient MP4 for a video job", async () => {
    videoMock.renderGradientVideo.mockResolvedValue({
      body: Buffer.from("fake-mp4"),
      width: 854,
      height: 480,
      durationMs: 2000,
    });

    const result = await run({
      settings: {
        mode: "video",
        resolution: "480p",
        aspectRatio: "16:9",
        durationSeconds: 2,
        audio: false,
        task: null,
      },
    });

    expect(videoMock.renderGradientVideo).toHaveBeenCalledWith(
      expect.objectContaining({ width: 854, height: 480, durationSeconds: 2, audio: false }),
    );
    expect(result.ok && result.output).toMatchObject({
      contentType: "video/mp4",
      width: 854,
      height: 480,
      durationMs: 2000,
      aspectRatio: "16:9",
    });
  });

  it("fails for good when the prompt asks to", async () => {
    await expect(run({ prompt: "a lighthouse [FAIL]" })).resolves.toEqual({
      ok: false,
      code: "provider_error",
      retryable: false,
    });
  });

  it("returns playable audio and checkpoints only on first submission", async () => {
    const onSubmitting = vi.fn();
    const audio = { onSubmitting, settings: { ...job.settings, mode: "audio", resolution: "WAV", durationSeconds: 2 } };
    const result = await run(audio);
    expect(result.ok && result.output.contentType).toBe("audio/wav");
    expect(result.ok && result.output.body.toString("ascii", 0, 4)).toBe("RIFF");
    expect((await run({ ...audio, resumeTask: true })).ok).toBe(true);
    expect(onSubmitting).toHaveBeenCalledTimes(1);
  });

  it.each(["timeout", "rate-limit", "retry", "lost-response", "expired-url"])(
    "recovers %s without a second submission",
    async (marker) => {
      const onSubmitting = vi.fn();
      const prompt = "first shot [" + marker + "]";
      expect(await run({ prompt, onSubmitting })).toMatchObject({ ok: false, retryable: true });
      expect((await run({ prompt, onSubmitting, resumeTask: true })).ok).toBe(true);
      expect(onSubmitting).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["unauthorized", "invalid-output"])("rejects %s instead of publishing an asset", async (marker) => {
    expect(await run({ prompt: "scene [" + marker + "]" })).toMatchObject({ ok: false, retryable: false });
  });

  it("takes a moment, like a real render", async () => {
    let settled = false;
    const pending = fakeProvider.run(job).finally(() => {
      settled = true;
    });

    await vi.advanceTimersByTimeAsync(FAKE_PROVIDER.renderDelayMs - 1);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toBe(true);
    await pending;
  });
});

it.each([
  ["Bearer wrong", "application/json", "[]", 401],
  ["Bearer local", "text/plain", "[]", 415],
  ["Bearer local", "application/json", "{", 400],
  ["Bearer local", "application/json", "null", 400],
  ["Bearer local", "application/json", "[]", 400],
])("rejects invalid local requests with status %s %s %s %i", async (authorization, type, body, status) => {
  const send = createFakeTransport(job);
  const response = await send("https://api.runware.ai/v1", {
    method: "POST",
    headers: { authorization, "content-type": type },
    body,
  });

  expect(response.status).toBe(status);
  expect(await response.json()).toMatchObject({ errors: [{ taskUUID: job.generationId }] });
});

it("resumes an already completed task immediately after a worker restart", async () => {
  const submittedAt = new Date(Date.now() - 60000).toISOString();
  const send = createFakeTransport({ ...job, resumeTask: true, submittedAt });
  const response = await send("https://api.runware.ai/v1", {
    method: "POST",
    headers: { authorization: "Bearer local", "content-type": "application/json" },
    body: JSON.stringify([{ taskUUID: job.generationId, taskType: "getResponse" }]),
  });

  expect(await response.json()).toMatchObject({ data: [{ status: "success", taskUUID: job.generationId }] });
});

it("starts the clock only on acceptance and keeps it across duplicate submits", async () => {
  vi.useFakeTimers();
  try {
    const send = createFakeTransport(job);
    const post = (taskType: string, fields = {}) =>
      send("https://api.runware.ai/v1", {
        method: "POST",
        headers: { authorization: "Bearer local", "content-type": "application/json" },
        body: JSON.stringify([{ taskUUID: job.generationId, taskType, ...fields }]),
      });
    const submit = { model: job.providerModelKey, deliveryMethod: "async" };
    const output = "https://output.invalid/" + job.generationId;
    await vi.advanceTimersByTimeAsync(6000);
    expect((await post("getResponse")).status).toBe(404);
    expect((await post("imageInference", submit)).status).toBe(200);
    await vi.advanceTimersByTimeAsync(4000);
    expect((await send(output)).status).toBe(404);
    expect((await post("imageInference", submit)).status).toBe(200);
    expect((await post("imageInference", { ...submit, width: 512 })).status).toBe(400);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await (await post("getResponse")).json()).toMatchObject({ data: [{ status: "success", imageURL: output }] });
  } finally {
    vi.useRealTimers();
  }
});
