// @vitest-environment node
import { historyPath, readGenerations } from "./query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SubmitGenerationInput } from "./types";

const engineSendMock = vi.hoisted(() => vi.fn());
const updateTagMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/engine/data", () => ({ engineSend: engineSendMock }));
vi.mock("next/cache", () => ({ updateTag: updateTagMock }));

import { deleteGeneration, revalidateUserMedia, submitGeneration } from "./actions";

const input: SubmitGenerationInput = {
  idempotencyKey: "key-1",
  prompt: "a lighthouse",
  modelId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  settings: {
    mode: "video",
    resolution: "720p",
    aspectRatio: "16:9",
    durationSeconds: 5,
    audio: false,
    task: "text_to_video",
  },
  inputs: [],
};

const generation = {
  id: "99999999-9999-4999-8999-999999999999",
  status: "queued" as const,
  priceMicros: 430_000,
  currency: "USD",
  outputAssetId: null,
  failureCode: null,
  createdAt: "2026-11-26T09:00:00.000Z",
  completedAt: null,
};

describe("submitGeneration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("posts the generation with its idempotency key", async () => {
    engineSendMock.mockResolvedValue({ ok: true, data: { generation } });

    await expect(submitGeneration(input)).resolves.toEqual({ ok: true, generation });
    expect(engineSendMock).toHaveBeenCalledWith("/api/v1/generations", {
      method: "POST",
      headers: { "Idempotency-Key": "key-1" },
      body: {
        kind: "create",
        prompt: "a lighthouse",
        modelId: input.modelId,
        settings: input.settings,
        inputs: [],
      },
    });
  });

  it("passes the engine's failure through", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 402, message: "Insufficient funds." });

    await expect(submitGeneration(input)).resolves.toEqual({
      ok: false,
      status: 402,
      message: "Insufficient funds.",
    });
  });
});

describe("getGenerations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads one page of the mode's generation history", async () => {
    const view = {
      ...generation,
      prompt: "a lighthouse",
      modelId: input.modelId,
      settings: input.settings,
      inputs: [],
      output: null,
    };
    engineSendMock.mockResolvedValue({ ok: true, data: { generations: [view], nextCursor: "next-id", total: 5 } });

    await expect(readGenerations(historyPath("video", null))).resolves.toEqual({
      ok: true,
      generations: [view],
      nextCursor: "next-id",
      total: 5,
    });
    expect(engineSendMock).toHaveBeenCalledWith("/api/v1/generations?status=succeeded&mode=video&limit=20", {});
  });

  it("passes the cursor and read failure through", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 401, message: "Sign in." });

    await expect(readGenerations(historyPath("image", "next-id"))).resolves.toEqual({
      ok: false,
      status: 401,
      message: "Sign in.",
    });
    expect(engineSendMock).toHaveBeenCalledWith(
      "/api/v1/generations?status=succeeded&mode=image&limit=20&cursor=next-id",
      {},
    );
  });
});

describe("revalidateUserMedia", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("expires every cached user-media read after a generation finishes", async () => {
    await revalidateUserMedia();

    expect(updateTagMock).toHaveBeenCalledWith("user-media");
  });
});

describe("deleteGeneration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deletes the generation and refreshes the media lists", async () => {
    engineSendMock.mockResolvedValue({ ok: true, data: undefined });

    await expect(deleteGeneration("gen-1")).resolves.toEqual({ ok: true });
    expect(engineSendMock).toHaveBeenCalledWith("/api/v1/generations/gen-1", { method: "DELETE" });
    expect(updateTagMock).toHaveBeenCalledWith("user-media");
  });

  it("passes a delete failure through without revalidating", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 409, message: "Not finished." });

    await expect(deleteGeneration("gen-1")).resolves.toEqual({
      ok: false,
      status: 409,
      message: "Not finished.",
    });
    expect(updateTagMock).not.toHaveBeenCalled();
  });
});
