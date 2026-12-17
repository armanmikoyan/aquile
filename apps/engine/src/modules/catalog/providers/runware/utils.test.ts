import { describe, expect, it } from "vitest";
import type { RunwareModelSchema, RunwareTaskSchema } from "./types";
import { durationOptions, inputKinds, sizePresets, toCapabilities, toCost, toSyncUpdate, toVendor } from "./utils";

function schema(info: Partial<RunwareModelSchema["info"]>, task: RunwareTaskSchema = {}): RunwareModelSchema {
  return {
    info: { "x-air-id": "vendor:model@1", "x-status": "live", "x-capabilities": [], ...info },
    components: { schemas: { RequestBody: { items: task } } },
  };
}

const preset = (title: string) => ({ title, properties: {} });

const seedance = schema(
  {
    "x-capabilities": ["text-to-video", "image-to-video", "video-to-video", "edit", "audio"],
    "x-pricing": {
      currency: "USD",
      rates: [
        { amount: 0.07393, unit: "durationSecond", label: "480p" },
        { amount: 0.15899, unit: "durationSecond", label: "720p" },
      ],
    },
  },
  {
    properties: {
      inputs: { properties: { referenceImages: {}, frameImages: {}, referenceVideos: {}, referenceAudios: {} } },
      resolution: { type: "string", enum: ["480p", "720p"] },
      duration: { type: "integer", minimum: 4, maximum: 7 },
    },
    allOf: [
      { dependentRequired: { width: ["height"] } },
      { oneOf: [preset("480p (16:9)"), preset("480p (9:16)"), preset("720p (16:9)"), preset("720p (1:1)")] },
    ],
  },
);

function specialized(taskType: string, inputs: Record<string, object> = { image: {} }, extra: object = {}) {
  return schema(
    { "x-capabilities": ["image-to-image"] },
    {
      properties: {
        taskType: { const: taskType },
        inputs: { properties: inputs },
        ...extra,
      },
    },
  );
}

describe("runware utils", () => {
  it("reads resolution and aspect ratio from size preset titles", () => {
    expect(sizePresets(seedance.components.schemas.RequestBody.items.allOf)).toEqual([
      { resolution: "480p", aspectRatio: "16:9" },
      { resolution: "480p", aspectRatio: "9:16" },
      { resolution: "720p", aspectRatio: "16:9" },
      { resolution: "720p", aspectRatio: "1:1" },
    ]);
  });

  it("lists durations from an enum or a minimum and maximum", () => {
    expect(durationOptions({ enum: [4, 6, 8] })).toEqual([4, 6, 8]);
    expect(durationOptions({ minimum: 4, maximum: 7 })).toEqual([4, 5, 6, 7]);
    expect(durationOptions(undefined)).toEqual([]);
  });

  it("reads durations from a oneOf range, ignoring non-numeric options", () => {
    expect(
      durationOptions({ type: ["integer", "string"], oneOf: [{ minimum: 4, maximum: 6 }, { type: "string" }] }),
    ).toEqual([4, 5, 6]);
  });

  it("maps input names to input kinds", () => {
    expect(inputKinds(["frameImages", "referenceAudios"])).toEqual(["image", "audio"]);
    expect(inputKinds(["video"])).toEqual(["video"]);
  });

  it("builds catalog capabilities from a model schema", () => {
    expect(toCapabilities(seedance)).toEqual({
      modes: ["video"],
      inputs: ["image", "video", "audio"],
      resolutions: ["480p", "720p"],
      durationsSeconds: [4, 5, 6, 7],
      aspectRatios: ["16:9", "9:16", "1:1"],
      audio: true,
      tasks: [
        "text_to_video",
        "image_to_video",
        "video_to_video",
        "reference_image",
        "motion_control",
        "audio_to_video",
      ],
      inputSlots: [
        { role: "first_frame", kind: "image", min: 1, max: 1 },
        { role: "reference_image", kind: "image", min: 1, max: 1 },
        { role: "reference_video", kind: "video", min: 1, max: 1 },
        { role: "reference_audio", kind: "audio", min: 1, max: 1 },
      ],
    });
  });

  it("classifies speech, music and voice-change models for the studio features", () => {
    const speech = schema(
      { "x-capabilities": ["text-to-audio", "audio-to-audio"] },
      {
        properties: {
          inputs: { properties: { referenceAudios: { maxItems: 3 } } },
          outputFormat: { type: "string", enum: ["MP3", "WAV"] },
        },
      },
    );
    const music = schema(
      { "x-capabilities": ["text-to-audio"] },
      {
        properties: {
          inputs: { properties: {} },
          outputFormat: { type: "string", enum: ["MP3", "WAV"] },
        },
      },
    );

    expect(toCapabilities(speech, "minimax:speech@2.8").tasks).toEqual([
      "text_to_audio",
      "audio_to_audio",
      "text_to_speech",
      "voice_change",
    ]);
    expect(toCapabilities(music, "minimax:music@2.6").tasks).toEqual(["text_to_audio", "text_to_music"]);
  });

  it("derives inpaint from a mask plus reference images without treating generic tags as utility tasks", () => {
    const nano = schema(
      { "x-capabilities": ["text-to-image", "image-to-image", "edit"] },
      {
        properties: {
          taskType: { const: "imageInference" },
          inputs: {
            properties: {
              maskImage: {},
              referenceImages: { maxItems: 14 },
              referenceVideos: { maxItems: 10 },
            },
          },
        },
      },
    );
    const generic = schema(
      { "x-capabilities": ["text-to-image", "image-to-image", "upscale", "vectorize"] },
      { properties: { inputs: { properties: { referenceImages: { maxItems: 2 } } } } },
    );

    expect(toCapabilities(nano)).toMatchObject({
      tasks: ["text_to_image", "image_to_image", "reference_image", "inpaint"],
      inputSlots: [
        { role: "reference_image", kind: "image", min: 1, max: 14 },
        { role: "mask_image", kind: "image", min: 1, max: 1 },
        { role: "reference_video", kind: "video", min: 1, max: 10 },
      ],
    });
    expect(toCapabilities(generic).tasks).toEqual(["text_to_image", "image_to_image", "reference_image"]);
  });

  it("reads specialized Runware utility tasks from taskType and their image inputs", () => {
    expect(
      toCapabilities(specialized("upscale", { image: {} }, { upscaleFactor: { type: "integer", enum: [2, 4] } })),
    ).toEqual({
      modes: ["image"],
      inputs: ["image"],
      resolutions: ["2x", "4x"],
      durationsSeconds: [],
      aspectRatios: ["Original"],
      audio: false,
      tasks: ["upscale"],
      inputSlots: [{ role: "source_image", kind: "image", min: 1, max: 1 }],
    });
    expect(toCapabilities(specialized("removeBackground"))).toMatchObject({
      resolutions: ["Original"],
      tasks: ["remove_background"],
    });
    expect(toCapabilities(specialized("vectorize"))).toMatchObject({
      resolutions: ["Original"],
      tasks: ["vectorize"],
    });
  });

  it("falls back to preset resolutions when the schema has no resolution enum", () => {
    const seedream = schema(
      { "x-capabilities": ["text-to-image"] },
      { allOf: [{ oneOf: [preset("1K (1:1)"), preset("2K (16:9)")] }] },
    );

    expect(toCapabilities(seedream)).toMatchObject({ modes: ["image"], resolutions: ["1K", "2K"], audio: false });
  });

  it("takes the highest rate as the upstream cost", () => {
    expect(toCost(seedance)).toEqual({ micros: 158_990, unit: "per_second" });
    expect(toCost(schema({ "x-pricing": { currency: "USD", rates: [{ amount: 0.03, unit: "output" }] } }))).toEqual({
      micros: 30_000,
      unit: "per_image",
    });
  });

  it("leaves input surcharges out of the cost", () => {
    const nanoBanana = schema({
      "x-pricing": {
        currency: "USD",
        rates: [
          { amount: 0.04657, unit: "output", label: "0.5K" },
          { amount: 0.15295, unit: "output", label: "4K" },
          { amount: 0.00028, unit: "inputImage" },
        ],
      },
    });

    expect(toCost(nanoBanana)).toEqual({ micros: 152_950, unit: "per_image" });
  });

  it("reads the vendor from the model's creator", () => {
    const withCreator = schema({ "x-creator": { id: "google", name: "Google", logo: "https://assets/google.png" } });

    expect(toVendor(withCreator)).toEqual({ id: "google", name: "Google", logoUrl: "https://assets/google.png" });
    expect(toVendor(schema({}))).toBeNull();
  });

  it("reports no cost when units are mixed or unknown", () => {
    const flux = schema({
      "x-pricing": {
        currency: "USD",
        rates: [
          { amount: 0.03, unit: "outputMegapixel" },
          { amount: 0.015, unit: "inputMegapixel" },
        ],
      },
    });

    expect(toCost(flux)).toBeNull();
    expect(toCost(schema({}))).toBeNull();
  });

  it("marks a missing or retired model inactive", () => {
    expect(toSyncUpdate("vendor:gone@1", null)).toEqual({
      providerModelKey: "vendor:gone@1",
      active: false,
      capabilities: null,
      cost: null,
      vendor: null,
    });
    expect(toSyncUpdate("vendor:model@1", schema({ "x-status": "deprecated" })).active).toBe(false);
    expect(toSyncUpdate("vendor:model@1", seedance).active).toBe(true);
  });
});
