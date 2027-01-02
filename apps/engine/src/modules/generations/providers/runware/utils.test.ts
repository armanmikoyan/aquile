import { describe, expect, it } from "vitest";
import type { GenerationTask } from "@/modules/catalog";
import type { ProviderInput, ProviderJob } from "../types";
import { buildRunwareTask, toOutputFile } from "./utils";

function job(overrides: Partial<ProviderJob["settings"]> = {}, inputs: ProviderInput[] = []): ProviderJob {
  return {
    generationId: "gen_1",
    modelId: "mdl_1",
    providerModelKey: "runware:model@1",
    presets: [
      { resolution: "2K", aspectRatio: "1:1", width: 2048, height: 2048 },
      { resolution: "720p", aspectRatio: "16:9", width: 1280, height: 720 },
      { resolution: "4K", aspectRatio: "4:3", width: 3326, height: 2494 },
      { resolution: "0.5K", aspectRatio: "3:2", width: 632, height: 424 },
    ],
    prompt: "a lighthouse at dusk",
    settings: {
      mode: "image",
      resolution: "1024",
      aspectRatio: "1:1",
      durationSeconds: null,
      audio: false,
      task: "text_to_image" as GenerationTask | null,
      ...overrides,
    },
    inputs,
  };
}

const reference: ProviderInput = {
  assetId: "asset_1",
  role: "reference_image",
  url: "https://assets.test/source.png",
};
const sourceVideo: ProviderInput = {
  assetId: "asset_2",
  role: "source_video",
  url: "https://assets.test/source.mp4",
};

describe("runware generation utils", () => {
  it("allows a Seedance reference alone but requires text for Muse", () => {
    const input = job({ mode: "video", resolution: "720p", aspectRatio: "16:9", task: "reference_image" }, [reference]);
    input.prompt = null;
    expect(buildRunwareTask({ ...input, providerModelKey: "bytedance:seedance@2.6" }, "reference")).not.toHaveProperty(
      "positivePrompt",
    );
    expect(() => buildRunwareTask({ ...input, providerModelKey: "meta:muse@video-2" }, "reference")).toThrow(
      "Enter a prompt",
    );
  });

  it("uses input sizing for PixVerse and explicitly disables default Wan audio", () => {
    const input = job({ mode: "video", resolution: "720p", aspectRatio: "16:9", task: "reference_image" }, [reference]);
    const request = buildRunwareTask({ ...input, providerModelKey: "pixverse:1@8" }, "reference");
    expect(request.resolution).toBe("720p");
    expect(request).not.toHaveProperty("width");
    expect(buildRunwareTask({ ...input, providerModelKey: "alibaba:wan@3.0" }, "wan").settings).toEqual({
      audio: false,
    });
  });

  it("enables lyrics generation for prompt-only MiniMax music", () => {
    const input = job({ mode: "audio", resolution: "MP3", task: "text_to_music" });
    expect(buildRunwareTask({ ...input, providerModelKey: "minimax:music@2.6" }, "music").settings).toEqual({
      lyricsOptimizer: true,
    });
  });
  it("sends reference images through imageInference with its prompt and dimensions", () => {
    const request = buildRunwareTask(job({ resolution: "2K" }, [reference]), "task_1");

    expect(request).toMatchObject({
      taskType: "imageInference",
      model: "runware:model@1",
      positivePrompt: "a lighthouse at dusk",
      width: 2048,
      height: 2048,
      inputs: { referenceImages: ["https://assets.test/source.png"] },
    });
  });

  it("orders frame images by role even if the last frame was attached first", () => {
    const request = buildRunwareTask(
      job(
        {
          mode: "video",
          resolution: "720p",
          aspectRatio: "16:9",
          durationSeconds: 6,
          task: "first_last_frame",
        },
        [
          { assetId: "asset_2", role: "last_frame", url: "https://assets.test/last.png" },
          { assetId: "asset_1", role: "first_frame", url: "https://assets.test/first.png" },
        ],
      ),
      "task_1",
    );

    expect(request).toMatchObject({
      taskType: "videoInference",
      duration: 6,
      inputs: {
        frameImages: ["https://assets.test/first.png", "https://assets.test/last.png"],
      },
    });
  });

  it("sends video-to-video source clips as the video input", () => {
    const request = buildRunwareTask(
      job(
        {
          mode: "video",
          resolution: "720p",
          aspectRatio: "16:9",
          durationSeconds: 6,
          task: "video_to_video",
        },
        [sourceVideo],
      ),
      "task_1",
    );

    expect(request).toMatchObject({
      taskType: "videoInference",
      inputs: { video: "https://assets.test/source.mp4" },
    });
  });

  it("sends audio generations through audioInference with the chosen format", () => {
    const request = buildRunwareTask(
      job({
        mode: "audio",
        resolution: "MP3",
        aspectRatio: "1:1",
        durationSeconds: 5,
        task: "text_to_audio",
      }),
      "task_1",
    );

    expect(request).toMatchObject({
      taskType: "audioInference",
      positivePrompt: "a lighthouse at dusk",
      outputFormat: "MP3",
      duration: 5,
    });
    expect(request).not.toHaveProperty("inputs");
  });

  it.each(["text_to_speech", "text_to_audio", null] as const)(
    "uses MiniMax speech.text and its published voice for %s",
    (task) => {
      const request = buildRunwareTask(
        {
          ...job({ mode: "audio", resolution: "WAV", task }),
          providerModelKey: "minimax:speech@2.8",
          prompt: "Part one.\nPart two.",
        },
        "speech",
      );
      expect(request).toEqual({
        taskUUID: "speech",
        model: "minimax:speech@2.8",
        taskType: "audioInference",
        deliveryMethod: "async",
        includeCost: true,
        outputFormat: "WAV",
        speech: { text: "Part one.\nPart two.", voice: "English_expressive_narrator" },
      });
    },
  );

  it("sends Fish cues without a MiniMax voice or positivePrompt and rejects unimplemented speech", () => {
    const speech = {
      ...job({ mode: "audio", resolution: "MP3", task: "text_to_speech" }),
      providerModelKey: "fishaudio:s2.1@pro",
      prompt: "[laughs] Hello.",
    };
    const request = buildRunwareTask(speech, "fish");
    expect(request.speech).toEqual({ text: "[laughs] Hello." });
    expect(request).not.toHaveProperty("positivePrompt");
    expect(request).not.toHaveProperty("duration");
    expect(() => buildRunwareTask({ ...speech, prompt: "a".repeat(3001) }, "too-long")).toThrow("3000");
    expect(() => buildRunwareTask({ ...speech, providerModelKey: "inworld:tts@2" }, "unsupported")).toThrow(
      "Unsupported speech",
    );
  });

  it("does not submit an empty required prompt after stripping handles", () => {
    const video = job(
      { mode: "video", resolution: "720p", aspectRatio: "16:9", durationSeconds: 8, task: "reference_image" },
      [reference],
    );
    expect(() => buildRunwareTask({ ...video, prompt: "@Image 1", providerModelKey: "google:3@2" }, "empty")).toThrow(
      expect.objectContaining({ code: "unsupported_settings", retryable: false }),
    );
  });

  it.each([false, true])("sends an explicit audio choice of %s to Veo and Seedance", (audio) => {
    const video = job(
      { mode: "video", resolution: "720p", aspectRatio: "16:9", durationSeconds: 8, task: "reference_image", audio },
      [reference],
    );
    video.prompt = "Animate @Image 1 in the rain";
    const veo = buildRunwareTask({ ...video, providerModelKey: "google:3@2" }, "veo");
    expect(veo).toMatchObject({
      providerSettings: { google: { generateAudio: audio } },
      positivePrompt: "Animate in the rain",
      width: 1280,
      height: 720,
      duration: 8,
    });
    expect(veo).not.toHaveProperty("settings");
    const seedance = buildRunwareTask({ ...video, providerModelKey: "bytedance:seedance@2.5" }, "seedance");
    expect(seedance).toMatchObject({ settings: { audio }, positivePrompt: "Animate @Image1 in the rain" });
    expect(seedance).not.toHaveProperty("providerSettings");
  });

  it.each(["google:3@2", "bytedance:seedance@2.5"])(
    "lets %s infer frame aspect without fabricating output dimensions",
    (providerModelKey) => {
      const framed = {
        ...job({ mode: "video", resolution: "720p", aspectRatio: "16:9", durationSeconds: 6, task: "image_to_video" }, [
          { ...reference, role: "first_frame" },
        ]),
        providerModelKey,
      };
      const request = buildRunwareTask(framed, "framed");
      expect(request.resolution).toBe("720p");
      expect(request).not.toHaveProperty("width");
      expect(request).not.toHaveProperty("height");
      expect(toOutputFile(framed, new Response(), Buffer.from("video"))).toMatchObject({
        width: null,
        height: null,
        aspectRatio: null,
      });
    },
  );

  it("omits resolution and dimensions for Veo extensions", () => {
    const video = job(
      { mode: "video", resolution: "720p", aspectRatio: "16:9", durationSeconds: 7, task: "video_to_video" },
      [sourceVideo],
    );
    const request = buildRunwareTask({ ...video, providerModelKey: "google:3@2" }, "veo");
    expect(request).toMatchObject({ duration: 7, inputs: { video: sourceVideo.url } });
    expect(request).not.toHaveProperty("width");
    expect(request).not.toHaveProperty("height");
    expect(request).not.toHaveProperty("resolution");
  });

  it("omits dimensions when the model exposes Original resolution or aspect", () => {
    const request = buildRunwareTask(job({ resolution: "Original", aspectRatio: "Original" }), "task_1");

    expect(request).not.toHaveProperty("width");
    expect(request).not.toHaveProperty("height");
  });

  it.each([
    ["image", "0.5K", "3:2", 632, 424],
    ["video", "4k", "4:3", 3326, 2494],
  ] as const)(
    "uses the exact %s preset in the request and output metadata",
    (mode, resolution, aspectRatio, width, height) => {
      const generation = job({ mode, resolution, aspectRatio });
      expect(buildRunwareTask(generation, "preset")).toMatchObject({ width, height });
      expect(toOutputFile(generation, new Response(), Buffer.from("output"))).toMatchObject({ width, height });
    },
  );

  it("does not synthesize dimensions after a previously selected size disappears", () => {
    expect(() => buildRunwareTask(job({ resolution: "2K", aspectRatio: "4:3" }), "invalid")).toThrow(
      "No Runware preset",
    );
  });
});

it.each([
  ["bytedance:seedance@2.6", "Replace @Video1 with @Image1", "auto"],
  ["alibaba:happywan@prime", "Replace Video 1 with Image 1", "auto"],
  ["klingai:kling-video@4.0", "Replace <<<video_1>>> with <<<image_1>>>", 5],
] as const)("sends a source video and ordered image references to %s", (providerModelKey, positivePrompt, duration) => {
  const video = job({ mode: "video", task: "character_swap", resolution: "720p", durationSeconds: 5 }, [
    sourceVideo,
    reference,
  ]);
  const request = buildRunwareTask({ ...video, providerModelKey, prompt: "Replace @Video 1 with @Image 1" }, "edit");
  expect(request).toMatchObject({
    positivePrompt: expect.stringContaining(positivePrompt),
    duration,
    inputs: { video: sourceVideo.url, referenceImages: [reference.url] },
  });
  expect(request).not.toHaveProperty("width");
  if (duration === "auto") expect(request.settings).toMatchObject({ operation: "edit" });
});

it("keeps the scene and character distinguishable in two-image edits", () => {
  const character = { ...reference, assetId: "character", url: "https://assets.test/person.png" };
  const draft = job({ task: "image_to_image", resolution: "2K" }, [reference, character]);
  const request = buildRunwareTask(
    { ...draft, prompt: "Replace the subject in @Image 1 with the character from @Image 2." },
    "scene",
  );
  expect(request).toMatchObject({
    positivePrompt: "Replace the subject in Image 1 with the character from Image 2.",
    inputs: { referenceImages: [reference.url, character.url] },
  });
});

it("uses Real-ESRGAN at 4x without a generation prompt or preset dimensions", () => {
  const input = job({ task: "upscale", resolution: "4x", aspectRatio: "Original", outputFormat: "WEBP" }, [reference]);
  input.providerModelKey = "runware:504@1";
  expect(buildRunwareTask(input, "task_1")).toEqual({
    taskUUID: "task_1",
    taskType: "upscale",
    model: "runware:504@1",
    deliveryMethod: "async",
    includeCost: true,
    inputs: { image: reference.url },
    upscaleFactor: 4,
    outputFormat: "WEBP",
  });
  expect(buildRunwareTask({ ...input, settings: { ...input.settings, resolution: "2x" } }, "task_1")).toMatchObject({
    upscaleFactor: 2,
  });
  expect(() => buildRunwareTask({ ...input, inputs: [] }, "task_1")).toThrow();
  expect(() => buildRunwareTask({ ...input, inputs: [reference, reference] }, "task_1")).toThrow();
  expect(toOutputFile(input, new Response(), Buffer.from("image")).contentType).toBe("image/webp");
});

describe("Studio workflows", () => {
  it.each(["sync:lipsync-2@1", "klingai:7@1"])("sends only source media for %s", (providerModelKey) => {
    const audio: ProviderInput = { role: "source_audio", assetId: "voice", url: "https://assets.test/voice.wav" };
    const input = job({ mode: "video", task: "lip_sync", durationSeconds: 5 }, [sourceVideo, audio]);
    const payload = buildRunwareTask({ ...input, prompt: null, providerModelKey }, "sync");
    expect(payload.inputs).toEqual({ video: sourceVideo.url, audio: audio.url });
    expect(payload).not.toHaveProperty("duration");
    expect(payload).not.toHaveProperty("positivePrompt");
    expect(() =>
      buildRunwareTask({ ...input, prompt: null, providerModelKey, inputs: [sourceVideo] }, "sync"),
    ).toThrow();
  });
  it("maps the motion reference and orientation separately from the character", () => {
    const input = job({ mode: "video", task: "motion_control", orientation: "image", keepOriginalSound: false }, [
      sourceVideo,
      reference,
    ]);
    expect(
      buildRunwareTask({ ...input, prompt: null, providerModelKey: "klingai:kling-video@3-pro" }, "motion"),
    ).toMatchObject({
      inputs: { referenceVideos: [sourceVideo.url], referenceImages: [reference.url] },
      providerSettings: { klingai: { characterOrientation: "image", keepOriginalSound: false } },
    });
  });
  it("accepts a swap with no instructions from the user", () => {
    const input = job({ mode: "video", resolution: "720p", task: "character_swap" }, [sourceVideo, reference]);
    expect(
      buildRunwareTask({ ...input, prompt: null, providerModelKey: "bytedance:seedance@2.6" }, "swap"),
    ).toMatchObject({
      positivePrompt: expect.stringContaining("character from @Image1"),
      settings: { operation: "edit" },
    });
  });
  it("requests an extension for a fixed duration", () => {
    const input = job({ mode: "video", resolution: "720p", task: "extend_video", durationSeconds: 5 }, [sourceVideo]);
    expect(buildRunwareTask({ ...input, providerModelKey: "bytedance:seedance@2.6" }, "extend")).toMatchObject({
      duration: 5,
      settings: { operation: "extend" },
    });
  });
  it("lets Mirelo derive the sound effect length from a video", () => {
    const input = job({ mode: "audio", resolution: "MP3", task: "video_to_audio", durationSeconds: 6 }, [sourceVideo]);
    const payload = buildRunwareTask({ ...input, prompt: null, providerModelKey: "mirelo:1@1" }, "sound");
    expect(payload.inputs).toEqual({ video: sourceVideo.url });
    expect(payload.outputFormat).toBe("WEBM");
    expect(payload).not.toHaveProperty("duration");
  });
  it("keeps supplied lyrics separate from instrumental mode", () => {
    const music = job({ mode: "audio", resolution: "MP3", task: "text_to_music", lyrics: "Blue horizon" });
    const providerModelKey = "minimax:music@2.6";
    expect(buildRunwareTask({ ...music, providerModelKey }, "song").settings).toEqual({ lyrics: "Blue horizon" });
    const track = job({ mode: "audio", resolution: "MP3", task: "instrumental" });
    expect(buildRunwareTask({ ...track, providerModelKey }, "track").settings).toEqual({ instrumental: true });
  });
});
