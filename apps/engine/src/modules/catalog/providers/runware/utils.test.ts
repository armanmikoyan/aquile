import { describe, expect, it } from "vitest";
import type { RunwareModelSchema, RunwareTaskSchema } from "./types";
import { durationOptions, sizePresets, toCapabilities, toCost, toSyncUpdate, toVendor } from "./utils";

function schema(info: Partial<RunwareModelSchema["info"]>, task: RunwareTaskSchema = {}): RunwareModelSchema {
  return {
    info: { "x-air-id": "vendor:model@1", "x-status": "live", "x-capabilities": [], ...info },
    components: { schemas: { RequestBody: { items: task } } },
  };
}

const preset = (title: string, width: number, height: number) => ({
  title,
  properties: { width: { const: width }, height: { const: height } },
});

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
      settings: { properties: { audio: { type: "boolean" } } },
      resolution: { type: "string", enum: ["480p", "720p"] },
      duration: { type: "integer", minimum: 4, maximum: 7 },
    },
    allOf: [
      { dependentRequired: { width: ["height"] } },
      {
        oneOf: [
          preset("480p (~16:9)", 854, 480),
          preset("480p (~9:16)", 480, 854),
          preset("720p (16:9)", 1280, 720),
          preset("720p (1:1)", 960, 960),
        ],
      },
    ],
  },
);

describe("runware utils", () => {
  it("keeps exact pixels for nested presets including approximate ratio labels", () => {
    expect(sizePresets(seedance.components.schemas.RequestBody.items.allOf)).toEqual([
      { resolution: "480p", aspectRatio: "16:9", width: 854, height: 480 },
      { resolution: "480p", aspectRatio: "9:16", width: 480, height: 854 },
      { resolution: "720p", aspectRatio: "16:9", width: 1280, height: 720 },
      { resolution: "720p", aspectRatio: "1:1", width: 960, height: 960 },
    ]);
    expect(sizePresets([{ title: "4K (1:1)" }, preset("4K (1:1)", -1, 4)])).toEqual([]);
  });

  it("matches title case to the resolution enum, without adding unsupported sizes", () => {
    const model = schema(
      { "x-capabilities": ["text-to-video"] },
      {
        properties: { resolution: { enum: ["720p", "4k"] }, duration: { enum: [4, 6, 8] } },
        allOf: [{ oneOf: [preset("4K (~4:3)", 3326, 2494)] }],
      },
    );
    expect(toCapabilities(model)).toMatchObject({
      presets: [{ resolution: "4k", aspectRatio: "4:3", width: 3326, height: 2494 }],
      resolutions: ["4k"],
      aspectRatios: ["4:3"],
    });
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

  it("builds catalog capabilities from a model schema", () => {
    expect(toCapabilities(seedance)).toEqual({
      modes: ["video"],
      inputs: ["image"],
      presets: sizePresets(seedance.components.schemas.RequestBody.items.allOf),
      resolutions: ["480p", "720p"],
      durationsSeconds: [4, 5, 6, 7],
      aspectRatios: ["16:9", "9:16", "1:1"],
      audio: true,
      tasks: ["text_to_video", "image_to_video", "reference_image"],
      inputSlots: [
        { role: "first_frame", kind: "image", min: 1, max: 1 },
        { role: "reference_image", kind: "image", min: 1, max: 1 },
      ],
    });
  });

  it("classifies speech and music models for the studio features", () => {
    const speech = schema(
      { "x-capabilities": ["text-to-audio", "audio-to-audio"] },
      {
        properties: {
          speech: { properties: { text: {} } },
          inputs: { properties: { referenceAudios: { maxItems: 3 } } },
          outputFormat: { type: "string", enum: ["MP3", "WAV"] },
        },
      },
    );
    const music = schema(
      { "x-capabilities": ["text-to-audio"] },
      {
        properties: {
          positivePrompt: {},
          inputs: { properties: {} },
          outputFormat: { type: "string", enum: ["MP3", "WAV"] },
        },
      },
    );

    expect(toCapabilities(speech, "minimax:speech@2.8").tasks).toEqual(["text_to_audio", "text_to_speech"]);
    expect(toCapabilities(speech, "fishaudio:s2.1@pro").tasks).toEqual(["text_to_audio", "text_to_speech"]);
    expect(toCapabilities(music, "vendor:audio@1").tasks).toEqual(["text_to_audio"]);
    expect(toCapabilities(music, "minimax:music@2.6").tasks).toEqual(["text_to_audio", "text_to_music"]);
  });

  it("only offers standalone input modes and writable video audio settings", () => {
    const model = schema(
      {
        "x-capabilities": ["text-to-video", "image-to-video", "video-to-video", "audio"],
        "x-modes": [
          { id: "text", inputs: [] },
          { id: "first-frame", inputs: ["frameImages"] },
          { id: "reference-images+video", inputs: ["referenceImages", "video"] },
        ],
      },
      {
        properties: {
          inputs: { properties: { frameImages: {}, referenceImages: {}, video: {} } },
          providerSettings: { properties: { google: { properties: { generateAudio: { type: "boolean" } } } } },
        },
      },
    );
    expect(toCapabilities(model, "google:3@2")).toMatchObject({
      audio: true,
      tasks: ["text_to_video", "image_to_video"],
      inputs: ["image"],
    });
    expect(toCapabilities(model, "vendor:other@1").audio).toBe(false);
  });

  it("does not publish tasks needing unknown voices, extra inputs, or unsupported inference types", () => {
    const speech = schema(
      { "x-capabilities": ["text-to-audio"] },
      {
        properties: {
          speech: { properties: { text: {} }, required: ["text", "voice"] },
          outputFormat: { enum: ["MP3"] },
        },
        required: ["speech", "model", "taskType"],
      },
    );
    expect(toSyncUpdate("inworld:tts@2", speech).active).toBe(false);
    expect(toSyncUpdate("fishaudio:s2.1@pro", speech).active).toBe(false);
    expect(toSyncUpdate("minimax:speech@2.8", speech).active).toBe(true);
    const unsupported = schema(
      { "x-capabilities": ["video-to-video"] },
      {
        properties: { inputs: { properties: { referenceVideos: {} } }, duration: { enum: [5] } },
        allOf: [{ oneOf: [preset("720p (16:9)", 1280, 720)] }],
      },
    );
    expect(toSyncUpdate("vendor:edit@1", unsupported)).toMatchObject({ active: false, capabilities: { tasks: [] } });
    expect(
      toSyncUpdate(
        "vendor:mask@1",
        schema(
          { "x-capabilities": ["text-to-image"] },
          {
            properties: { taskType: { const: "imageBackgroundRemoval" } },
            allOf: [{ oneOf: [preset("1K (1:1)", 1024, 1024)] }],
          },
        ),
      ).active,
    ).toBe(false);
    expect(toSyncUpdate("vendor:unknown@1", schema({ "x-capabilities": ["text-to-image"] })).active).toBe(false);
  });

  it("ignores removed utility tasks, masks and reference media inputs", () => {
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
      tasks: ["text_to_image", "image_to_image", "reference_image"],
      inputSlots: [{ role: "reference_image", kind: "image", min: 1, max: 14 }],
    });
    expect(toCapabilities(generic).tasks).toEqual(["text_to_image", "image_to_image", "reference_image"]);
  });

  it("falls back to preset resolutions when the schema has no resolution enum", () => {
    const seedream = schema(
      { "x-capabilities": ["text-to-image"] },
      { allOf: [{ oneOf: [preset("1K (1:1)", 1024, 1024), preset("2K (16:9)", 2048, 1152)] }] },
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
    expect(toCost(schema({ "x-pricing": { currency: "USD" } }))).toBeNull();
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
    expect(toSyncUpdate("vendor:model@1", schema({ "x-capabilities": ["upscale"] })).active).toBe(false);
    expect(toSyncUpdate("vendor:model@1", seedance).active).toBe(true);
  });
});
