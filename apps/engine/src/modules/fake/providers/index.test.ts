import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProviderJob } from "@/modules/generations";
import { fakeProvider } from "./index";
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
    vi.clearAllMocks();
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
