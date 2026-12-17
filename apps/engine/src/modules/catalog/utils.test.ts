import { describe, expect, it } from "vitest";
import type { CatalogModel, CatalogModelWithCost, ModelRow } from "./types";
import {
  filterModelsByMode,
  filterModelsByProvider,
  isGenerationMode,
  mapModelRow,
  mergeProviderUpdates,
  toPublicModel,
  validateModelCapabilities,
  validateModelInputs,
} from "./utils";

const videoModel: CatalogModelWithCost = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "aquile-motion-2",
  name: "Aquile Motion 2",
  summary: "Native audio and longer takes.",
  provider: "aquile",
  providerModelKey: "motion-2",
  vendor: null,
  capabilities: {
    modes: ["video"],
    inputs: ["image", "video"],
    resolutions: ["720p", "1080p"],
    durationsSeconds: [4, 5, 6, 8, 12],
    aspectRatios: ["16:9", "9:16", "1:1"],
    audio: true,
    tasks: [],
    inputSlots: [],
  },
  providerCostMicros: 55_000,
  providerCostUnit: "per_second",
  active: true,
  updatedAt: "2026-11-24T12:00:00.000Z",
};

const imageModel: CatalogModelWithCost = {
  id: "22222222-2222-4222-8222-222222222222",
  slug: "aquile-image-2",
  name: "Aquile Image 2",
  summary: "Everyday 1 MP images.",
  provider: "aquile",
  providerModelKey: "image-2",
  vendor: null,
  capabilities: {
    modes: ["image"],
    inputs: ["image"],
    resolutions: ["1 MP"],
    durationsSeconds: [],
    aspectRatios: ["16:9", "1:1"],
    audio: false,
    tasks: [],
    inputSlots: [],
  },
  providerCostMicros: 40_000,
  providerCostUnit: "per_image",
  active: true,
  updatedAt: "2026-11-24T12:00:00.000Z",
};

describe("catalog utils", () => {
  it("maps a database row and parses bigint provider cost strings", () => {
    const row: ModelRow = {
      id: videoModel.id,
      slug: videoModel.slug,
      name: videoModel.name,
      summary: videoModel.summary,
      provider: videoModel.provider,
      provider_model_key: videoModel.providerModelKey,
      vendor_id: null,
      vendor_name: null,
      vendor_logo_url: null,
      supported_modes: ["video", "unknown-mode"],
      supported_inputs: ["image", "video", "invalid-input"],
      supported_tasks: [],
      input_slots: [],
      resolutions: ["720p", "1080p"],
      durations_seconds: [4, 5, 6, 8, 12],
      aspect_ratios: ["16:9", "9:16", "1:1"],
      supports_audio: true,
      provider_cost_micros: "55000",
      provider_cost_unit: "per_second",
      sort_order: 10,
      active: true,
      updated_at: "2026-11-24T12:00:00.000Z",
    };

    expect(mapModelRow(row)).toEqual(videoModel);
  });

  it("strips upstream provider cost fields when converting to public model", () => {
    const publicModel = toPublicModel(videoModel);

    expect(publicModel).not.toHaveProperty("providerCostMicros");
    expect(publicModel).not.toHaveProperty("providerCostUnit");
    expect(publicModel.slug).toBe("aquile-motion-2");
    expect(publicModel.capabilities.audio).toBe(true);
  });

  it("checks valid generation modes and filters models", () => {
    expect(isGenerationMode("video")).toBe(true);
    expect(isGenerationMode("image")).toBe(true);
    expect(isGenerationMode("audio")).toBe(true);
    expect(isGenerationMode(undefined)).toBe(false);
    expect(isGenerationMode(["video"])).toBe(false);

    expect(filterModelsByMode([videoModel, imageModel], "video")).toEqual([videoModel]);
    expect(filterModelsByMode([videoModel, imageModel])).toEqual([videoModel, imageModel]);
    expect(filterModelsByProvider([videoModel, imageModel], "aquile")).toEqual([videoModel, imageModel]);
  });

  it("takes upstream capabilities and cost but keeps the catalog's name and summary", () => {
    const capabilities = { ...videoModel.capabilities, durationsSeconds: [4, 8] };
    const merged = mergeProviderUpdates(
      [videoModel, imageModel],
      [
        {
          providerModelKey: videoModel.providerModelKey,
          vendor: null,
          active: true,
          capabilities,
          cost: { micros: 52_000, unit: "per_second" },
        },
      ],
    );

    expect(merged).toEqual([
      {
        slug: videoModel.slug,
        name: videoModel.name,
        summary: videoModel.summary,
        provider: videoModel.provider,
        providerModelKey: videoModel.providerModelKey,
        vendor: null,
        capabilities,
        providerCostMicros: 52_000,
        providerCostUnit: "per_second",
        active: true,
      },
    ]);
  });

  it("drops upstream modes, inputs and cost units the catalog does not recognise", () => {
    const [merged] = mergeProviderUpdates(
      [videoModel],
      [
        {
          providerModelKey: videoModel.providerModelKey,
          vendor: null,
          active: true,
          capabilities: { ...videoModel.capabilities, modes: ["video", "3d"], inputs: ["image", "mesh"] },
          cost: { micros: 10_000, unit: "per_megapixel" },
        },
      ],
    );

    expect(merged?.capabilities).toMatchObject({ modes: ["video"], inputs: ["image"] });
    expect(merged).toMatchObject({
      providerCostMicros: videoModel.providerCostMicros,
      providerCostUnit: videoModel.providerCostUnit,
    });
  });

  it("keeps current capabilities and cost when the provider does not report them", () => {
    const [merged] = mergeProviderUpdates(
      [videoModel],
      [{ providerModelKey: videoModel.providerModelKey, active: false, capabilities: null, cost: null, vendor: null }],
    );

    expect(merged).toMatchObject({
      capabilities: videoModel.capabilities,
      providerCostMicros: videoModel.providerCostMicros,
      providerCostUnit: videoModel.providerCostUnit,
      active: false,
    });
  });

  it("accepts valid video and image generation settings", () => {
    expect(
      validateModelCapabilities(videoModel, {
        mode: "video",
        resolution: "1080p",
        durationSeconds: 6,
        aspectRatio: "16:9",
        audio: true,
        inputs: ["image"],
      }),
    ).toEqual({ ok: true, model: videoModel });

    expect(
      validateModelCapabilities(imageModel, {
        mode: "image",
        resolution: "1 MP",
        aspectRatio: "1:1",
        audio: false,
      }),
    ).toEqual({ ok: true, model: imageModel });
  });

  it("accepts resolution and aspect values when the model has not synced options", () => {
    const unsynced: CatalogModelWithCost = {
      ...imageModel,
      capabilities: { ...imageModel.capabilities, resolutions: [], aspectRatios: [] },
    };

    expect(
      validateModelCapabilities(unsynced, {
        mode: "image",
        resolution: "Original",
        aspectRatio: "Original",
        audio: false,
      }),
    ).toEqual({ ok: true, model: unsynced });
  });

  it("rejects a task the model does not declare", () => {
    expect(
      validateModelCapabilities(videoModel, {
        mode: "video",
        resolution: "1080p",
        durationSeconds: 6,
        aspectRatio: "16:9",
        task: "motion_control",
      }),
    ).toMatchObject({ ok: false, code: "unsupported_task" });
  });

  it("rejects inactive models and unsupported capabilities", () => {
    expect(
      validateModelCapabilities(
        { ...videoModel, active: false },
        { mode: "video", resolution: "1080p", durationSeconds: 6, aspectRatio: "16:9" },
      ),
    ).toMatchObject({ ok: false, code: "model_inactive" });

    expect(
      validateModelCapabilities(videoModel, {
        mode: "image",
        resolution: "1080p",
        aspectRatio: "16:9",
      }),
    ).toMatchObject({ ok: false, code: "unsupported_mode" });

    expect(
      validateModelCapabilities(videoModel, {
        mode: "video",
        resolution: "4K",
        durationSeconds: 6,
        aspectRatio: "16:9",
      }),
    ).toMatchObject({ ok: false, code: "unsupported_resolution" });

    expect(
      validateModelCapabilities(videoModel, {
        mode: "video",
        resolution: "1080p",
        durationSeconds: 6,
        aspectRatio: "21:9",
      }),
    ).toMatchObject({ ok: false, code: "unsupported_aspect_ratio" });

    expect(
      validateModelCapabilities(videoModel, {
        mode: "video",
        resolution: "1080p",
        durationSeconds: 30,
        aspectRatio: "16:9",
      }),
    ).toMatchObject({ ok: false, code: "unsupported_duration" });

    expect(
      validateModelCapabilities(imageModel, {
        mode: "image",
        resolution: "1 MP",
        durationSeconds: 5,
        aspectRatio: "1:1",
      }),
    ).toMatchObject({ ok: false, code: "unsupported_duration" });

    expect(
      validateModelCapabilities(imageModel, {
        mode: "image",
        resolution: "1 MP",
        aspectRatio: "1:1",
        audio: true,
      }),
    ).toMatchObject({ ok: false, code: "unsupported_audio" });

    expect(
      validateModelCapabilities(imageModel, {
        mode: "image",
        resolution: "1 MP",
        aspectRatio: "1:1",
        inputs: ["video"],
      }),
    ).toMatchObject({ ok: false, code: "unsupported_input" });
  });
});

describe("catalog input validation", () => {
  const slotted: CatalogModel = {
    ...videoModel,
    capabilities: {
      ...videoModel.capabilities,
      tasks: ["text_to_video", "video_to_video", "motion_control"],
      inputSlots: [
        { role: "source_video", kind: "video", min: 1, max: 1 },
        { role: "reference_video", kind: "video", min: 1, max: 1 },
        { role: "reference_image", kind: "image", min: 1, max: 1 },
      ],
    },
  };

  it("accepts the files a task needs", () => {
    expect(validateModelInputs(slotted, "text_to_video", [])).toEqual({ ok: true });
    expect(validateModelInputs(slotted, "video_to_video", [{ role: "source_video", kind: "video" }])).toEqual({
      ok: true,
    });
    expect(
      validateModelInputs(slotted, "motion_control", [
        { role: "reference_video", kind: "video" },
        { role: "reference_image", kind: "image" },
      ]),
    ).toEqual({ ok: true });
  });

  it("rejects missing, extra, or wrong-kind files", () => {
    expect(validateModelInputs(slotted, "video_to_video", [])).toMatchObject({
      ok: false,
      code: "missing_input",
    });
    expect(validateModelInputs(slotted, "motion_control", [{ role: "reference_video", kind: "video" }])).toMatchObject({
      ok: false,
      code: "missing_input",
    });
    expect(validateModelInputs(slotted, "video_to_video", [{ role: "reference_image", kind: "image" }])).toMatchObject({
      ok: false,
      code: "unsupported_input",
    });
    expect(validateModelInputs(slotted, "video_to_video", [{ role: "source_video", kind: "image" }])).toMatchObject({
      ok: false,
      code: "unsupported_input",
    });
  });

  it("rejects a task the model does not declare", () => {
    expect(validateModelInputs(slotted, "audio_to_video", [])).toMatchObject({
      ok: false,
      code: "unsupported_task",
    });
  });

  it("validates inpaint source and mask and image utility transforms", () => {
    const inpaint = {
      ...slotted,
      capabilities: {
        ...slotted.capabilities,
        tasks: ["inpaint" as const],
        inputSlots: [
          { role: "reference_image" as const, kind: "image" as const, min: 1, max: 14 },
          { role: "mask_image" as const, kind: "image" as const, min: 1, max: 1 },
        ],
      },
    };
    const upscale = {
      ...imageModel,
      capabilities: {
        ...imageModel.capabilities,
        tasks: ["upscale" as const],
        inputSlots: [{ role: "source_image" as const, kind: "image" as const, min: 1, max: 1 }],
      },
    };

    expect(
      validateModelInputs(inpaint, "inpaint", [
        { role: "reference_image", kind: "image" },
        { role: "mask_image", kind: "image" },
      ]),
    ).toEqual({ ok: true });
    expect(validateModelInputs(inpaint, "inpaint", [{ role: "reference_image", kind: "image" }])).toMatchObject({
      ok: false,
      code: "missing_input",
    });
    expect(validateModelInputs(upscale, "upscale", [{ role: "source_image", kind: "image" }])).toEqual({ ok: true });
    expect(validateModelInputs(upscale, "upscale", [])).toMatchObject({ ok: false, code: "missing_input" });
  });
});
