import { describe, expect, it } from "vitest";
import { testMediaItems } from "@/test/fixtures";
import type { EngineAssetView, EngineGenerationView, ModelOption, Offering } from "./types";
import {
  aspectRatioLabel,
  aspectRatiosFor,
  attachmentAsset,
  durationIndex,
  durationsFor,
  featuredModels,
  filterModels,
  formatDuration,
  formatDurationRange,
  formatRate,
  generationToRender,
  groupModelsByVendor,
  inputSlotsForTask,
  mergeRenders,
  modelsForMode,
  outputItem,
  quoteQuery,
  quoteTotalFor,
  referenceEntries,
  resolutionsFor,
  resolveGenerationTask,
  spokenDuration,
  slotHint,
  slotLabel,
  splitPromptReferences,
  supportsModelTask,
  toModelOption,
} from "./utils";

const model = (overrides: Partial<ModelOption> = {}): ModelOption => ({
  id: "mdl_test",
  slug: "aquile-test",
  displayName: "Aquile Test",
  summary: "Fast drafts and short motion tests.",
  capabilities: {
    modes: ["video"],
    inputs: ["image"],
    resolutions: ["720p", "1080p"],
    durationsSeconds: [4, 5, 6],
    aspectRatios: ["16:9", "9:16", "1:1"],
    audio: false,
    tasks: ["text_to_video"],
    inputSlots: [],
  },
  vendor: { id: "bytedance", name: "ByteDance", logoUrl: null },
  unit: "per_second",
  unitPrice: 0.085,
  priceVaries: false,
  tiers: [],
  resolutionMultipliers: {},
  audioMultiplier: 1,
  discountPercent: 0,
  example: { units: 6, total: 0.51 },
  ...overrides,
});

const offering = (price: Partial<Offering["price"]> = {}): Offering => ({
  model: {
    id: "mdl_test",
    slug: "aquile-test",
    name: "Aquile Test",
    summary: "Fast drafts and short motion tests.",
    vendor: { id: "bytedance", name: "ByteDance", logoUrl: null },
    capabilities: model().capabilities,
  },
  price: {
    unit: "per_second",
    unitPriceMicros: 85_000,
    rules: { tiers: [], resolutionMultipliers: {}, audioMultiplier: 1, discountPercent: 0 },
    example: { units: 6, totalMicros: 510_000 },
    currency: "USD",
    ...price,
  },
});

describe("toModelOption", () => {
  it("names the model and prices it in dollars", () => {
    expect(toModelOption(offering())).toEqual(model());
  });

  it("marks a price that rises with resolution or audio, and converts volume tiers", () => {
    const option = toModelOption(
      offering({
        rules: {
          tiers: [{ minQuantity: 10, unitPriceMicros: 60_000 }],
          resolutionMultipliers: { "1080p": 1.5 },
          audioMultiplier: 1,
          discountPercent: 0,
        },
      }),
    );

    expect(option.priceVaries).toBe(true);
    expect(option.tiers).toEqual([{ minQuantity: 10, unitPrice: 0.06 }]);
    expect(toModelOption(offering()).priceVaries).toBe(false);
  });
});

describe("modelsForMode", () => {
  it("keeps the models that support the mode, in order", () => {
    const imageModel = model({ id: "mdl_image", capabilities: { ...model().capabilities, modes: ["image"] } });

    expect(modelsForMode([model(), imageModel], "image")).toEqual([imageModel]);
    expect(modelsForMode([model(), imageModel], "video")).toEqual([model()]);
  });
});

describe("supportsModelTask", () => {
  const audioModel = (inputs: ModelOption["capabilities"]["inputs"]) =>
    model({
      capabilities: {
        ...model().capabilities,
        modes: ["audio"],
        inputs,
        resolutions: ["MP3"],
        durationsSeconds: [5],
        aspectRatios: ["1:1"],
        tasks: ["text_to_speech", "text_to_music", "voice_change"],
      },
    });

  it("uses only the tasks declared by the catalog", () => {
    expect(supportsModelTask(audioModel(["audio"]), "text_to_speech")).toBe(true);
    expect(supportsModelTask(audioModel(["audio"]), "text_to_music")).toBe(true);
    expect(supportsModelTask(audioModel(["audio"]), "voice_change")).toBe(true);
    expect(supportsModelTask(audioModel(["audio"]), "image_to_audio")).toBe(false);
    expect(supportsModelTask(audioModel(["audio"]), "video_to_audio")).toBe(false);
    expect(supportsModelTask(audioModel(["image"]), "text_to_speech")).toBe(true);
    expect(supportsModelTask(model(), "text_to_speech")).toBe(false);
    expect(supportsModelTask(model(), "text_to_video")).toBe(true);
    expect(supportsModelTask({ capabilities: { ...model().capabilities, tasks: [] } }, "text_to_video")).toBe(false);
  });

  it("handles image utility tasks only when the catalog declares them", () => {
    const basicImage = model({
      capabilities: {
        ...model().capabilities,
        modes: ["image"],
        inputs: ["image"],
        resolutions: ["1 MP"],
        durationsSeconds: [],
        tasks: ["text_to_image", "image_to_image", "reference_image"],
        inputSlots: [{ role: "reference_image", kind: "image", min: 1, max: 9 }],
      },
    });
    const inpaint = model({
      capabilities: {
        ...basicImage.capabilities,
        tasks: ["text_to_image", "image_to_image", "inpaint"],
        inputSlots: [
          { role: "reference_image", kind: "image", min: 1, max: 14 },
          { role: "mask_image", kind: "image", min: 1, max: 1 },
        ],
      },
    });
    const vectorize = model({
      capabilities: {
        ...basicImage.capabilities,
        resolutions: ["Original"],
        aspectRatios: ["Original"],
        tasks: ["vectorize"],
        inputSlots: [{ role: "source_image", kind: "image", min: 1, max: 1 }],
      },
    });

    expect(supportsModelTask(inpaint, "inpaint")).toBe(true);
    expect(supportsModelTask(vectorize, "vectorize")).toBe(true);
    expect(supportsModelTask(inpaint, "vectorize")).toBe(false);
    expect(supportsModelTask(basicImage, "upscale")).toBe(false);
    expect(supportsModelTask(basicImage, "inpaint")).toBe(false);
    expect(inputSlotsForTask(inpaint, "inpaint")).toEqual([
      { role: "reference_image", kind: "image", min: 1, max: 14 },
      { role: "mask_image", kind: "image", min: 1, max: 1 },
    ]);
    expect(inputSlotsForTask(vectorize, "vectorize")).toEqual([
      { role: "source_image", kind: "image", min: 1, max: 1 },
    ]);
    expect(inputSlotsForTask(basicImage, "vectorize")).toEqual([]);
  });

  it("returns only the catalog slots a task reads", () => {
    const audio = audioModel(["audio"]);
    expect(inputSlotsForTask(audio, "text_to_speech")).toEqual([]);
    expect(inputSlotsForTask(audio, "voice_change")).toEqual([]);
    const withSlots = model({
      capabilities: {
        ...audio.capabilities,
        inputSlots: [{ role: "reference_audio", kind: "audio", min: 1, max: 1 }],
      },
    });
    expect(inputSlotsForTask(withSlots, "voice_change")).toEqual([
      { role: "reference_audio", kind: "audio", min: 1, max: 1 },
    ]);
  });

  it("turns reference images into the reference task", () => {
    expect(resolveGenerationTask("text_to_video", [{ role: "reference_image" }])).toBe("reference_image");
    expect(resolveGenerationTask("text_to_video", [])).toBe("text_to_video");
  });
});

describe("groupModelsByVendor", () => {
  it("keeps vendors in first-seen order and gathers models without a vendor", () => {
    const bytedance = model({ id: "one" });
    const other = model({ id: "none", vendor: null });
    const openai = model({ id: "two", vendor: { id: "openai", name: "OpenAI", logoUrl: null } });
    const secondBytedance = model({ id: "three" });

    expect(groupModelsByVendor([bytedance, other, openai, secondBytedance])).toEqual([
      { key: "bytedance", name: "ByteDance", models: [bytedance, secondBytedance] },
      { key: "other", name: "Other", models: [other] },
      { key: "openai", name: "OpenAI", models: [openai] },
    ]);
  });
});

describe("featuredModels", () => {
  it("ranks the most capable models first and caps the list", () => {
    const plain = model({
      id: "plain",
      capabilities: {
        ...model().capabilities,
        audio: false,
        resolutions: ["720p"],
        durationsSeconds: [4],
        aspectRatios: ["16:9"],
      },
    });
    const rich = model({
      id: "rich",
      capabilities: {
        ...model().capabilities,
        audio: true,
        resolutions: ["720p", "1080p", "4K"],
        durationsSeconds: [4, 6, 8],
        aspectRatios: ["16:9", "9:16", "1:1", "4:3"],
      },
    });

    expect(featuredModels([plain, rich])).toEqual([rich, plain]);
    expect(featuredModels([plain, rich], 1)).toEqual([rich]);
  });
});

describe("filterModels", () => {
  it("matches names, vendors, summaries and capabilities, ignoring case", () => {
    const video = model();
    const image = model({
      id: "image",
      displayName: "Aquile Image",
      summary: "Everyday images.",
      vendor: { id: "openai", name: "OpenAI", logoUrl: null },
      capabilities: {
        ...model().capabilities,
        modes: ["image"],
        inputs: ["image"],
        resolutions: ["1 MP"],
        durationsSeconds: [],
      },
    });

    expect(filterModels([video, image], "BYTE")).toEqual([video]);
    expect(filterModels([video, image], "EVERYDAY")).toEqual([image]);
    expect(filterModels([video, image], "1080p")).toEqual([video]);
    expect(filterModels([video, image], "   ")).toEqual([video, image]);
  });
});

describe("referenceEntries", () => {
  it("labels attached assets per media kind, in attachment order", () => {
    const entries = referenceEntries(
      [
        { assetId: testMediaItems[1].id, role: "first_frame" },
        { assetId: testMediaItems[3].id, role: "last_frame" },
        { assetId: testMediaItems[0].id, role: "reference_video" },
        { assetId: testMediaItems[2].id, role: "source_video" },
      ],
      testMediaItems,
    );

    expect(entries.map((entry) => entry.label)).toEqual(["@Image 1", "@Image 2", "@Video 1", "@Video 2"]);
  });

  it("labels audio references and skips ones missing from the library", () => {
    const audio = { ...testMediaItems[1], id: "audio-1", kind: "audio" as const, title: "Voiceover" };
    const entries = referenceEntries(
      [
        { assetId: audio.id, role: "reference_audio" },
        { assetId: "missing", role: "reference_audio" },
      ],
      [audio],
    );

    expect(entries).toEqual([expect.objectContaining({ asset: audio, label: "@Audio 1" })]);
  });

  it("splits prompt references and leaves unknown handles as text", () => {
    const audio = { ...testMediaItems[1], id: "audio-1", kind: "audio" as const, title: "Voiceover" };
    const entries = referenceEntries([{ assetId: audio.id, role: "reference_audio" }], [audio]);
    const parts = splitPromptReferences(
      "Use @Audio 1 with @Image 9",
      new Map(entries.map((entry) => [entry.label, entry])),
    );

    expect(parts.map((part) => [part.part, Boolean(part.reference)])).toEqual([
      ["Use ", false],
      ["@Audio 1", true],
      [" with ", false],
      ["@Image 9", false],
      ["", false],
    ]);
  });

  it("resolves system presets that are not in the user library", () => {
    const preset = { ...testMediaItems[0], id: "system-preset" };
    const entries = referenceEntries([{ assetId: preset.id, role: "reference_video" }], [], [preset]);

    expect(entries).toEqual([expect.objectContaining({ asset: preset, label: "@Video 1" })]);
  });
});

describe("formatting", () => {
  it("labels durations in seconds", () => {
    expect(formatDuration(5)).toBe("5s");
  });

  it("labels the duration range and speaks the value", () => {
    expect(formatDurationRange([4, 5, 6, 15])).toBe("4–15s");
    expect(formatDurationRange([5])).toBe("5s");
    expect(formatDurationRange([])).toBe("");
    expect(spokenDuration(6)).toBe("6 seconds");
  });

  it("finds the slider stop for a duration, falling back to the first", () => {
    expect(durationIndex([4, 6, 7, 8], 7)).toBe(2);
    expect(durationIndex([4, 6, 7, 8], 5)).toBe(0);
  });

  it("shows the rate with its unit", () => {
    expect(formatRate(model())).toBe("$0.085/s");
    expect(formatRate(model({ unit: "per_image", unitPrice: 0.07 }))).toBe("$0.07/image");
  });

  it("matches attachment names and labels task slots", () => {
    expect(attachmentAsset(testMediaItems, "  ")).toBeNull();
    expect(attachmentAsset(testMediaItems, "motion clip 01.mp4")).toBe(testMediaItems[0]);
    expect(attachmentAsset(testMediaItems, "missing.mp4")).toBeNull();
    expect(slotLabel("motion_control", "reference_video")).toBe("Motion video");
    expect(slotLabel("motion_control", "reference_image")).toBe("Character image");
    expect(slotLabel("motion_control", "source_video")).toBe("Motion video");
    expect(slotLabel("text_to_video", "reference_video")).toBe("Reference video");
    expect(slotLabel("inpaint", "reference_image")).toBe("Source image");
    expect(slotLabel("inpaint", "mask_image")).toBe("Mask image");
    expect(slotLabel("upscale", "source_image")).toBe("Source image");
    expect(slotHint("inpaint", "reference_image")).toContain("image to edit");
    expect(slotHint("inpaint", "mask_image")).toContain("White marks");
    expect(slotHint("vectorize", "source_image")).toContain("trace");
    expect(slotHint("motion_control", "reference_video")).toContain("3–30s");
    expect(slotHint("motion_control", "reference_image")).toContain("face and body");
    expect(slotHint("text_to_video", "reference_audio")).toContain("soundtrack");
  });
});

describe("quoteTotalFor", () => {
  it("applies resolution, audio, duration and discounts like the engine", () => {
    expect(quoteTotalFor(model(), "720p", 5, false)).toBeCloseTo(0.425, 6);
    expect(
      quoteTotalFor(model({ resolutionMultipliers: { "1080p": 1.5 }, audioMultiplier: 1.2 }), "1080p", 5, true),
    ).toBeCloseTo(0.765, 6);
    expect(
      quoteTotalFor(model({ unit: "per_image", unitPrice: 0.07, discountPercent: 10 }), "1 MP", 99, false),
    ).toBeCloseTo(0.063, 6);
  });
});

describe("quoteQuery", () => {
  it("sends the video settings with the duration", () => {
    const params = new URLSearchParams(
      quoteQuery({
        modelId: "mdl_test",
        mode: "video",
        resolution: "1080p",
        aspectRatio: "16:9",
        durationSeconds: 5,
        audio: true,
      }),
    );

    expect(Object.fromEntries(params)).toEqual({
      kind: "create",
      modelId: "mdl_test",
      mode: "video",
      resolution: "1080p",
      aspectRatio: "16:9",
      audio: "true",
      durationSeconds: "5",
    });
  });

  it("leaves the duration out for images", () => {
    const params = new URLSearchParams(
      quoteQuery({
        modelId: "mdl_test",
        mode: "image",
        resolution: "1 MP",
        aspectRatio: "1:1",
        durationSeconds: null,
        audio: false,
      }),
    );

    expect(params.has("durationSeconds")).toBe(false);
  });
});

const generation = (overrides: Partial<EngineGenerationView> = {}): EngineGenerationView => ({
  id: "99999999-9999-4999-8999-999999999999",
  status: "succeeded",
  prompt: "a lighthouse",
  modelId: "mdl_test",
  settings: {
    mode: "video",
    resolution: "720p",
    aspectRatio: "16:9",
    durationSeconds: 5,
    audio: false,
    task: "text_to_video",
  },
  inputs: [{ assetId: "asset-in", role: "reference_image", url: "https://cdn.test/input", kind: "image" }],
  priceMicros: 510_000,
  currency: "USD",
  outputAssetId: "asset-out",
  output: {
    id: "asset-out",
    kind: "video",
    origin: "generated",
    contentType: "video/mp4",
    sizeBytes: 1024,
    width: 1280,
    height: 720,
    durationMs: 5000,
    aspectRatio: "16:9",
    createdAt: "2026-11-26T09:00:00.000Z",
    url: "https://cdn.test/out.mp4",
    urlExpiresAt: null,
    status: "ready",
  },
  failureCode: null,
  createdAt: "2026-11-26T09:00:00.000Z",
  completedAt: "2026-11-26T09:01:00.000Z",
  ...overrides,
});

describe("generation history", () => {
  it("maps a failed generation without an output", () => {
    const render = generationToRender(generation({ output: null, status: "failed" }), "Model");

    expect(render.output).toBeNull();
  });

  it("formats output cards for audio, dimensioned and fallback assets", () => {
    const base: EngineAssetView = generation().output!;
    const audio = { ...base, kind: "audio" as const, aspectRatio: null, width: null, height: null };

    expect(outputItem({ ...base, url: null }, "p", "M")).toBeNull();
    expect(outputItem({ ...base, aspectRatio: null }, "p", "M")?.aspect).toBe("1280 / 720");
    expect(outputItem({ ...base, aspectRatio: "4:3" }, "p", "M")?.aspect).toBe("4 / 3");
    expect(outputItem(audio, "p", "M")?.aspect).toBe("16 / 9");
  });

  it("maps a completed generation to a take", () => {
    const render = generationToRender(generation(), "Aquile Motion 2");

    expect(render).toMatchObject({
      id: generation().id,
      generationId: generation().id,
      prompt: "a lighthouse",
      modelName: "Aquile Motion 2",
      status: "succeeded",
      price: 0.51,
      failureCode: null,
      output: { src: "https://cdn.test/out.mp4", model: "Aquile Motion 2" },
      inputs: [{ assetId: "asset-in", role: "reference_image" }],
    });
  });

  it("keeps the newest copy of each generation and sorts newest first", () => {
    const older = generationToRender(generation({ id: "11111111-1111-4111-8111-111111111111" }), "Model");
    const newer = generationToRender(
      generation({ id: "22222222-2222-4222-8222-222222222222", createdAt: "2026-11-27T09:00:00.000Z" }),
      "Model",
    );
    const withOutput = { ...older, status: "succeeded" as const, output: newer.output };
    const withoutOutput = { ...older, status: "running" as const, output: null };

    expect(mergeRenders([withoutOutput], [withOutput], [newer]).map((render) => render.id)).toEqual([
      newer.id,
      older.id,
    ]);
    expect(mergeRenders([withoutOutput], [withOutput])[0]).toMatchObject({ status: "succeeded" });
  });
});

describe("generation presets", () => {
  it("keeps every aspect ratio the model advertises", () => {
    const values = [
      "1:1",
      "3:2",
      "2:3",
      "4:3",
      "3:4",
      "4:5",
      "5:4",
      "9:16",
      "16:9",
      "21:9",
      "4:1",
      "1:4",
      "8:1",
      "1:8",
    ];
    const ratios = aspectRatiosFor(model({ capabilities: { ...model().capabilities, aspectRatios: values } }));

    expect(ratios.map((ratio) => ratio.value)).toEqual(values);
    expect(ratios[0]).toMatchObject({ label: "Square" });
    expect(ratios[1]).toMatchObject({ label: "Landscape" });
    expect(ratios[2]).toMatchObject({ label: "Portrait" });
    expect(aspectRatioLabel("9:16")).toBe("Portrait");
    expect(aspectRatioLabel("21:9")).toBe("Landscape");
  });

  it("only exposes settings the selected model advertises", () => {
    const turbo = model();
    expect(aspectRatiosFor(turbo).map((ratio) => ratio.value)).toEqual(["16:9", "9:16", "1:1"]);
    expect(durationsFor(turbo)).toEqual([4, 5, 6]);
    expect(resolutionsFor(turbo)).toEqual(["720p", "1080p"]);
    expect(turbo.capabilities.audio).toBe(false);
  });

  it("returns no durations for a imageModel model", () => {
    expect(durationsFor(model({ capabilities: { ...model().capabilities, durationsSeconds: [] } }))).toEqual([]);
  });
});
