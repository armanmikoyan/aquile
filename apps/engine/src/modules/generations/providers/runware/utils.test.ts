import { describe, expect, it } from "vitest";
import type { GenerationTask } from "@/modules/catalog";
import type { ProviderInput, ProviderJob } from "../types";
import { buildRunwareTask, toOutputFile } from "./utils";

function job(overrides: Partial<ProviderJob["settings"]> = {}, inputs: ProviderInput[] = []): ProviderJob {
  return {
    generationId: "gen_1",
    modelId: "mdl_1",
    providerModelKey: "runware:model@1",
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

  it("sends first and last frames as frame images", () => {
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
          { assetId: "asset_1", role: "first_frame", url: "https://assets.test/first.png" },
          { assetId: "asset_2", role: "last_frame", url: "https://assets.test/last.png" },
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
        task: "text_to_speech",
      }),
      "task_1",
    );

    expect(request).toMatchObject({
      taskType: "audioInference",
      outputFormat: "MP3",
      duration: 5,
    });
    expect(request).not.toHaveProperty("inputs");
  });

  it("omits dimensions when the model exposes Original resolution or aspect", () => {
    const request = buildRunwareTask(job({ resolution: "Original", aspectRatio: "Original" }), "task_1");

    expect(request).not.toHaveProperty("width");
    expect(request).not.toHaveProperty("height");
  });

  it("keeps dimensions for standard image generations", () => {
    const response = new Response("image", { headers: { "content-type": "image/png" } });
    const output = toOutputFile(job({ resolution: "2 MP", aspectRatio: "16:9" }), response, Buffer.from("image"));

    expect(output).toMatchObject({ width: 1886, height: 1060, aspectRatio: "16:9" });
  });
});
