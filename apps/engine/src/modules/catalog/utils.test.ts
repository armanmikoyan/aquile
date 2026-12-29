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
  active: true,
  updatedAt: "2026-11-24T12:00:00.000Z",
};

describe("catalog utils", () => {
  const presets = [
    { resolution: "720p", aspectRatio: "9:16", width: 720, height: 1280 },
    { resolution: "1080p", aspectRatio: "16:9", width: 1920, height: 1080 },
  ];

  it("maps a database row", () => {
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
      size_presets: presets,
      resolutions: ["720p", "1080p"],
      durations_seconds: [4, 5, 6, 8, 12],
      aspect_ratios: ["16:9", "9:16", "1:1"],
      supports_audio: true,
      sort_order: 10,
      active: true,
      provider_available: true,
      updated_at: "2026-11-24T12:00:00.000Z",
    };

    expect(mapModelRow(row)).toEqual({ ...videoModel, presets });
    expect(mapModelRow({ ...row, active: false }).active).toBe(false);
    expect(mapModelRow({ ...row, provider_available: false }).active).toBe(false);
  });

  it("strips internal presets when converting to public model", () => {
    const publicModel = toPublicModel({ ...videoModel, presets });

    expect(publicModel).not.toHaveProperty("presets");
    expect(publicModel.slug).toBe("aquile-motion-2");
    expect(publicModel.capabilities.audio).toBe(true);
    expect(publicModel.capabilities.aspectRatiosByResolution).toEqual({ "720p": ["9:16"], "1080p": ["16:9"] });
  });

  it("advertises the same task-specific durations that validation accepts", () => {
    const model = toPublicModel({
      ...videoModel,
      provider: "runware",
      providerModelKey: "google:3@2",
      capabilities: {
        ...videoModel.capabilities,
        durationsSeconds: [4, 6, 7, 8],
        tasks: ["video_to_video", "reference_image", "text_to_video"],
      },
    });
    expect(model.capabilities.durationsByTask).toEqual({
      video_to_video: [7],
      reference_image: [8],
      text_to_video: [4, 6, 8],
    });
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

  it("takes upstream capabilities but keeps the catalog's name and summary", () => {
    const capabilities = { ...videoModel.capabilities, durationsSeconds: [4, 8] };
    const merged = mergeProviderUpdates(
      [videoModel, imageModel],
      [
        {
          providerModelKey: videoModel.providerModelKey,
          vendor: null,
          active: true,
          capabilities: { ...capabilities, presets },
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
        presets,
        active: true,
      },
    ]);
  });

  it("drops upstream modes and inputs the catalog does not recognise", () => {
    const [merged] = mergeProviderUpdates(
      [videoModel],
      [
        {
          providerModelKey: videoModel.providerModelKey,
          vendor: null,
          active: true,
          capabilities: { ...videoModel.capabilities, modes: ["video", "3d"], inputs: ["image", "mesh"] },
        },
      ],
    );

    expect(merged?.capabilities).toMatchObject({ modes: ["video"], inputs: ["image"] });
  });

  it("keeps current capabilities when the provider does not report them", () => {
    const [merged] = mergeProviderUpdates(
      [{ ...videoModel, presets }],
      [{ providerModelKey: videoModel.providerModelKey, active: false, capabilities: null, vendor: null }],
    );

    expect(merged).toMatchObject({
      capabilities: videoModel.capabilities,
      presets,
      active: false,
    });
  });

  it("validates the exact resolution and aspect pair before quoting", () => {
    const model = { ...videoModel, provider: "runware", presets };
    const settings = { mode: "video" as const, resolution: "720p", aspectRatio: "16:9", durationSeconds: 6 };
    expect(validateModelCapabilities(model, settings)).toMatchObject({ ok: false, code: "unsupported_size" });
    expect(validateModelCapabilities(model, { ...settings, aspectRatio: "9:16" })).toMatchObject({ ok: true });
    expect(validateModelCapabilities({ ...model, presets: [] }, settings)).toMatchObject({
      ok: false,
      code: "unsupported_size",
    });
  });

  it.each([
    ["text_to_video", 7, false],
    ["text_to_video", 4, true],
    ["image_to_video", 6, true],
    ["first_last_frame", 7, false],
    ["video_to_video", 7, true],
    ["video_to_video", 8, false],
    ["reference_image", 6, false],
    ["reference_image", 8, true],
    [null, 7, false],
  ] as const)("checks Veo task %s at %i seconds", (task, durationSeconds, ok) => {
    const model: CatalogModelWithCost = {
      ...videoModel,
      presets,
      provider: "runware",
      providerModelKey: "google:3@2",
      capabilities: {
        ...videoModel.capabilities,
        durationsSeconds: [4, 6, 7, 8],
        tasks: ["text_to_video", "image_to_video", "first_last_frame", "reference_image", "video_to_video"],
      },
    };
    expect(
      validateModelCapabilities(model, {
        mode: "video",
        resolution: "720p",
        aspectRatio: "9:16",
        durationSeconds,
        task,
      }),
    ).toMatchObject(ok ? { ok } : { ok, code: "unsupported_duration" });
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
        task: "reference_image",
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
      tasks: ["text_to_video", "video_to_video", "reference_image", "first_last_frame"],
      inputSlots: [
        { role: "source_video", kind: "video", min: 1, max: 1 },
        { role: "reference_image", kind: "image", min: 1, max: 9 },
        { role: "first_frame", kind: "image", min: 1, max: 1 },
        { role: "last_frame", kind: "image", min: 1, max: 1 },
      ],
    },
  };

  it("allows optional edit references on verified models and requires them for character swaps", () => {
    const editor = { ...slotted, provider: "runware", providerModelKey: "bytedance:seedance@2.6" };
    const clip = { role: "source_video", kind: "video" } as const;
    const image = { role: "reference_image", kind: "image" } as const;
    expect(validateModelInputs(editor, "video_to_video", [clip, image])).toEqual({ ok: true });
    expect(validateModelInputs(editor, "video_to_video", [image])).toMatchObject({ code: "missing_input" });
    expect(validateModelInputs(slotted, "video_to_video", [clip, image])).toMatchObject({ code: "unsupported_input" });
    expect(validateModelInputs(editor, "character_swap", [clip, image])).toEqual({ ok: true });
    expect(validateModelInputs(editor, "character_swap", [clip])).toMatchObject({ code: "missing_input" });
    expect(validateModelInputs(editor, "video_to_video", [clip])).toEqual({ ok: true });
    expect(validateModelInputs(editor, "character_swap", [image])).toMatchObject({ code: "missing_input" });
    expect(
      validateModelInputs({ ...editor, providerModelKey: "pixverse:1@8" }, "character_swap", [clip, image]),
    ).toMatchObject({ code: "unsupported_task" });
  });

  it("accepts the files a task needs", () => {
    expect(validateModelInputs(slotted, "text_to_video", [])).toEqual({ ok: true });
    expect(validateModelInputs(slotted, "video_to_video", [{ role: "source_video", kind: "video" }])).toEqual({
      ok: true,
    });
    expect(validateModelInputs(slotted, "reference_image", [{ role: "reference_image", kind: "image" }])).toEqual({
      ok: true,
    });
    expect(
      validateModelInputs(slotted, "first_last_frame", [
        { role: "first_frame", kind: "image" },
        { role: "last_frame", kind: "image" },
      ]),
    ).toEqual({ ok: true });
  });

  it("enforces each slot's maximum count", () => {
    const image = { role: "reference_image" as const, kind: "image" as const };

    expect(
      validateModelInputs(
        slotted,
        "reference_image",
        Array.from({ length: 10 }, () => image),
      ),
    ).toMatchObject({
      ok: false,
      code: "unsupported_input",
    });
  });

  it("does not let a missing Runware task bypass the role or duration rules", () => {
    const model = { ...slotted, provider: "runware", providerModelKey: "google:3@2" };
    expect(validateModelInputs(model, null, [{ role: "source_video", kind: "video" }])).toMatchObject({
      ok: false,
      code: "unsupported_task",
    });
    expect(validateModelInputs(model, null, [])).toEqual({ ok: true });
  });

  it("rejects missing, extra, or wrong-kind files", () => {
    expect(validateModelInputs(slotted, "video_to_video", [])).toMatchObject({
      ok: false,
      code: "missing_input",
    });
    expect(validateModelInputs(slotted, "first_last_frame", [{ role: "first_frame", kind: "image" }])).toMatchObject({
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
    expect(validateModelInputs(slotted, "image_to_image", [{ role: "reference_image", kind: "image" }])).toMatchObject({
      ok: false,
      code: "unsupported_task",
    });
  });
});
