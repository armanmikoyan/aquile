import { describe, expect, it } from "vitest";
import { GENERATION_ERRORS } from "./constants";
import { parseCreateRequest, parseGenerationListQuery, parseIdempotencyKey, retryDelaySeconds } from "./utils";

const ASSET = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const body = {
  kind: "create",
  prompt: "  a lighthouse at dusk  ",
  modelId: "runware:kling",
  settings: { mode: "video", resolution: "720p", aspectRatio: "16:9", durationSeconds: 5 },
};

describe("parseIdempotencyKey", () => {
  it("requires the header", () => {
    expect(parseIdempotencyKey(undefined)).toEqual({ ok: false, message: GENERATION_ERRORS.missingKey });
  });

  it("rejects blank and oversized keys", () => {
    expect(parseIdempotencyKey(" ").ok).toBe(false);
    expect(parseIdempotencyKey("k".repeat(201)).ok).toBe(false);
  });

  it("trims a valid key", () => {
    expect(parseIdempotencyKey(" key-1 ")).toEqual({ ok: true, value: "key-1" });
  });
});

describe("parseGenerationListQuery", () => {
  it("deduplicates requested IDs and rejects invalid or mixed batches", () => {
    expect(parseGenerationListQuery({ ids: [ASSET, ASSET].join(",") })).toMatchObject({
      ok: true,
      value: { ids: [ASSET] },
    });
    for (const query of [{ ids: "bad" }, { ids: ASSET, status: "active" }, { ids: Array(21).fill(ASSET).join(",") }])
      expect(parseGenerationListQuery(query).ok).toBe(false);
  });
  it("reads the page and defaults the status filter", () => {
    expect(parseGenerationListQuery({})).toEqual({
      ok: true,
      value: { limit: 20, cursor: null, status: null, mode: null },
    });
  });

  it("accepts active and concrete statuses", () => {
    expect(parseGenerationListQuery({ status: "completed" })).toMatchObject({
      ok: true,
      value: { status: "completed" },
    });
    expect(parseGenerationListQuery({ status: "active" })).toMatchObject({ ok: true, value: { status: "active" } });
    expect(parseGenerationListQuery({ status: "succeeded" })).toMatchObject({
      ok: true,
      value: { status: "succeeded" },
    });
  });

  it("accepts a generation mode", () => {
    expect(parseGenerationListQuery({ mode: "video" })).toMatchObject({ ok: true, value: { mode: "video" } });
    expect(parseGenerationListQuery({ mode: "image" })).toMatchObject({ ok: true, value: { mode: "image" } });
    expect(parseGenerationListQuery({ mode: "audio" })).toMatchObject({ ok: true, value: { mode: "audio" } });
  });

  it("rejects an unknown status", () => {
    expect(parseGenerationListQuery({ status: "paused" })).toEqual({
      ok: false,
      message: GENERATION_ERRORS.invalidStatus,
    });
  });

  it("rejects an unknown mode", () => {
    expect(parseGenerationListQuery({ mode: "podcast" })).toEqual({
      ok: false,
      message: GENERATION_ERRORS.invalidMode,
    });
  });
});

describe("parseCreateRequest", () => {
  it("preserves the accepted price cap, including zero", () => {
    expect(parseCreateRequest({ ...body, maxPriceMicros: 0 })).toMatchObject({
      ok: true,
      value: { maxPriceMicros: 0 },
    });
    for (const maxPriceMicros of [null, "0", -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(parseCreateRequest({ ...body, maxPriceMicros })).toEqual({
        ok: false,
        message: GENERATION_ERRORS.invalidMaxPrice,
      });
    }
  });

  it("reads a create request and fills the optional fields", () => {
    expect(parseCreateRequest(body)).toEqual({
      ok: true,
      value: {
        kind: "create",
        prompt: "a lighthouse at dusk",
        modelId: "runware:kling",
        settings: {
          mode: "video",
          resolution: "720p",
          aspectRatio: "16:9",
          durationSeconds: 5,
          audio: false,
          task: null,
        },
        inputs: [],
      },
    });
  });

  it("keeps inputs with their roles", () => {
    const parsed = parseCreateRequest({ ...body, inputs: [{ assetId: ASSET, role: " subject " }] });

    expect(parsed.ok && parsed.value.inputs).toEqual([{ assetId: ASSET, role: "subject" }]);
  });

  it.each([
    [{ ...body, kind: "remix" }, GENERATION_ERRORS.invalidKind],
    [{ ...body, prompt: 5 }, GENERATION_ERRORS.invalidPrompt],
    [{ ...body, modelId: "" }, GENERATION_ERRORS.invalidModel],
    [{ ...body, settings: { ...body.settings, mode: "podcast" } }, GENERATION_ERRORS.invalidSettings],
    [{ ...body, settings: { ...body.settings, durationSeconds: 2.5 } }, GENERATION_ERRORS.invalidSettings],
    [{ ...body, inputs: [{ assetId: "nope", role: "subject" }] }, GENERATION_ERRORS.invalidInputs],
    [{ ...body, prompt: "   " }, GENERATION_ERRORS.nothingToGenerate],
  ])("rejects %o", (input, message) => {
    expect(parseCreateRequest(input)).toEqual({ ok: false, message });
  });

  it("accepts an edit from inputs without a prompt", () => {
    expect(
      parseCreateRequest({ ...body, kind: "edit", prompt: null, inputs: [{ assetId: ASSET, role: "subject" }] }).ok,
    ).toBe(true);
  });

  it("rejects a missing body", () => {
    expect(parseCreateRequest(undefined)).toEqual({ ok: false, message: GENERATION_ERRORS.missingBody });
  });
});

describe("retryDelaySeconds", () => {
  it("waits longer after each attempt and holds at the last delay", () => {
    expect(retryDelaySeconds(1)).toBe(30);
    expect(retryDelaySeconds(2)).toBe(120);
    expect(retryDelaySeconds(9)).toBe(120);
  });
});

it("accepts a single image without a prompt and validates the upscale output format", () => {
  const settings = { mode: "image", resolution: "4x", aspectRatio: "Original", task: "upscale", outputFormat: "JPG" };
  const request = {
    kind: "create",
    modelId: "real-esrgan",
    settings,
    inputs: [{ assetId: ASSET, role: "reference_image" }],
  };
  expect(parseCreateRequest(request)).toMatchObject({ ok: true, value: { settings, prompt: null } });
  expect(parseCreateRequest({ ...request, settings: { ...settings, outputFormat: "SVG" } }).ok).toBe(false);
});

it("accepts the largest catalog reference set before applying model-specific limits", () => {
  const reference = { assetId: ASSET, role: "reference_image" };

  const inputs = [{ assetId: ASSET, role: "source_video" }, ...Array.from({ length: 50 }, () => ({ ...reference }))];
  expect(parseCreateRequest({ ...body, inputs }).ok).toBe(true);
  expect(parseCreateRequest({ ...body, inputs: [...inputs, reference] }).ok).toBe(false);
});
