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

const source = (url = "https://assets.test/source.png"): ProviderInput => ({
  assetId: "asset_1",
  role: "source_image",
  url,
});
const mask: ProviderInput = { assetId: "asset_2", role: "mask_image", url: "https://assets.test/mask.png" };
const reference: ProviderInput = { assetId: "asset_1", role: "reference_image", url: "https://assets.test/source.png" };

describe("runware generation utils", () => {
  it("sends inpaint through imageInference with reference images and a mask", () => {
    const request = buildRunwareTask(job({ task: "inpaint", resolution: "2K" }, [reference, mask]), "task_1");

    expect(request).toMatchObject({
      taskType: "imageInference",
      model: "runware:model@1",
      positivePrompt: "a lighthouse at dusk",
      width: 2048,
      height: 2048,
      inputs: {
        referenceImages: ["https://assets.test/source.png"],
        maskImage: "https://assets.test/mask.png",
      },
    });
  });

  it("sends upscale with its taskType, source image and factor without prompt or dimensions", () => {
    const request = buildRunwareTask(
      job({ task: "upscale", resolution: "4x", aspectRatio: "Original" }, [source()]),
      "task_1",
    );

    expect(request).toEqual({
      taskType: "upscale",
      taskUUID: "task_1",
      model: "runware:model@1",
      deliveryMethod: "async",
      upscaleFactor: 4,
      inputs: { image: "https://assets.test/source.png" },
    });
  });

  it.each([
    ["remove_background", "removeBackground"],
    ["vectorize", "vectorize"],
  ] as const)("sends %s as %s with only the source image", (task, taskType) => {
    const request = buildRunwareTask(
      job({ task, resolution: "Original", aspectRatio: "Original" }, [source()]),
      "task_1",
    );

    expect(request).toEqual({
      taskType,
      taskUUID: "task_1",
      model: "runware:model@1",
      deliveryMethod: "async",
      inputs: { image: "https://assets.test/source.png" },
    });
  });

  it("sends voice-change audio as the single audio field for voice models", () => {
    const request = buildRunwareTask(
      {
        ...job(
          {
            mode: "audio",
            resolution: "MP3",
            aspectRatio: "1:1",
            durationSeconds: 5,
            task: "voice_change",
          },
          [{ assetId: "asset_1", role: "reference_audio", url: "https://assets.test/voice.mp3" }],
        ),
        providerModelKey: "heygen:voice@1.0",
      },
      "task_1",
    );

    expect(request.inputs).toEqual({ audio: "https://assets.test/voice.mp3" });
  });

  it("leaves utility output dimensions and aspect unknown", () => {
    const response = new Response("image", { headers: { "content-type": "image/png" } });
    const output = toOutputFile(
      job({ task: "vectorize", resolution: "Original", aspectRatio: "Original" }),
      response,
      Buffer.from("image"),
    );

    expect(output).toMatchObject({ contentType: "image/png", width: null, height: null, aspectRatio: null });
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
