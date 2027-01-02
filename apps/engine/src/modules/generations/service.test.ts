vi.mock("@/infra/queue", () => ({
  enqueueGeneration: vi.fn(),
  queueEnvironment: () => "development",
}));
vi.mock("@/infra/database", () => ({ transaction: (work: (tx: object) => unknown) => work({}) }));
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Quote } from "@/modules/pricing";
import type { GenerationProvider } from "./providers/types";
import type { CreateGenerationRequest, Generation } from "./types";

const repositoryMock = vi.hoisted(() => ({
  insert: vi.fn(),
  findByIdempotencyKey: vi.fn(),
  findForUser: vi.fn(),
  findByOutputAssetForUser: vi.fn(),
  deleteFinishedForUser: vi.fn(),
  listForUser: vi.fn(),
  historyForUser: vi.fn(),
  listActiveForUser: vi.fn(),
  listByIdsForUser: vi.fn(),
  countForUser: vi.fn(),
  markDue: vi.fn(),
  removeUnpaid: vi.fn(),
  claimRecovery: vi.fn(),
  acknowledge: vi.fn(),
  renewLease: vi.fn(),
  checkpointSubmission: vi.fn(),
  claimDispatched: vi.fn(),
  requeue: vi.fn(),
  finish: vi.fn(),
}));
const billingMock = vi.hoisted(() => ({
  reserve: vi.fn(),
  capture: vi.fn(),
  release: vi.fn(),
  cancelIfUnfunded: vi.fn(),
}));
const catalogMock = vi.hoisted(() => ({ getStoredModel: vi.fn(), findPinnedModel: vi.fn() }));
const mediaMock = vi.hoisted(() => ({
  deleteOwnedAsset: vi.fn(),
  getVisibleAssets: vi.fn(),
  registerOutput: vi.fn(),
  publishOutput: vi.fn(),
}));
const pricingMock = vi.hoisted(() => ({ calculateQuote: vi.fn() }));

vi.mock("./repository", () => repositoryMock);
vi.mock("@/modules/billing", () => ({ billing: billingMock }));
vi.mock("@/modules/catalog", () => ({ catalog: catalogMock }));
vi.mock("@/modules/media", () => ({ media: mediaMock }));
vi.mock("@/modules/pricing", () => ({ pricing: pricingMock }));
vi.mock("@/infra/logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));

import * as service from "./service";

const USER = "11111111-1111-4111-8111-111111111111";
const ASSET = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const MODEL = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const OUTPUT = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const KEY = "key-1";

const settings = {
  mode: "video",
  resolution: "720p",
  aspectRatio: "16:9",
  durationSeconds: 5,
  audio: false,
  task: null,
} as const;

const request: CreateGenerationRequest = {
  kind: "create",
  prompt: "a lighthouse",
  modelId: "runware:kling",
  settings,
  inputs: [{ assetId: ASSET, role: "reference_image" }],
};

const quote = { modelId: MODEL, totalMicros: 510_000, currency: "USD" } as Quote;

const pending: Generation = {
  id: "99999999-9999-4999-8999-999999999999",
  userId: USER,
  idempotencyKey: KEY,
  kind: "create",
  prompt: "a lighthouse",
  modelId: MODEL,
  settings,
  inputs: request.inputs,
  quote,
  status: "queued",
  failureCode: null,
  outputAssetId: null,
  attempts: 0,
  runAfter: null,
  createdAt: "2026-11-26T09:00:00.000Z",
  completedAt: null,
};

const due: Generation = { ...pending, runAfter: "2026-11-26T09:00:01.000Z" };
const claimed: Generation = { ...due, status: "running", attempts: 1 };

function provider(run: GenerationProvider["run"]): GenerationProvider {
  return { name: "test", run };
}

describe("generation service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    billingMock.cancelIfUnfunded.mockResolvedValue(true);
    repositoryMock.findByIdempotencyKey.mockResolvedValue(null);
    repositoryMock.insert.mockResolvedValue(pending);
    repositoryMock.markDue.mockResolvedValue(due);
    mediaMock.getVisibleAssets.mockResolvedValue([{ id: ASSET, kind: "image", url: "https://cdn.test/asset" }]);
    catalogMock.getStoredModel.mockResolvedValue({
      id: MODEL,
      providerModelKey: "runware:kling",
      presets: [{ resolution: "720p", aspectRatio: "16:9", width: 1280, height: 720 }],
    });
    pricingMock.calculateQuote.mockResolvedValue(quote);
  });

  it("keeps active jobs outside the completed cursor without counting all history", async () => {
    repositoryMock.historyForUser.mockResolvedValue([
      { ...due, id: "new", status: "failed" },
      due,
      { ...due, id: "older", status: "succeeded" },
    ]);
    const page = await service.getHistory(USER, "video", 1);
    expect(repositoryMock.historyForUser).toHaveBeenCalledWith(USER, "video", 2);
    expect(repositoryMock.countForUser).not.toHaveBeenCalled();
    expect(page.generations.map((row) => row.id)).toEqual([due.id, "new"]);
    expect(page.nextCursor).toBe("new");
  });

  describe("listGenerations", () => {
    it("scopes polled IDs to the requesting user", async () => {
      repositoryMock.listByIdsForUser.mockResolvedValue([]);
      await service.listGenerations(USER, { limit: 20, cursor: null, status: null, mode: null, ids: [pending.id] });
      expect(repositoryMock.listByIdsForUser).toHaveBeenCalledWith(USER, [pending.id]);
      expect(repositoryMock.listActiveForUser).not.toHaveBeenCalled();
    });
    it("returns every active generation without paginating", async () => {
      repositoryMock.listActiveForUser.mockResolvedValue([]);

      await expect(
        service.listGenerations(USER, { limit: 2, cursor: null, status: "active", mode: null }),
      ).resolves.toEqual({
        generations: [],
        nextCursor: null,
        total: 0,
      });
      expect(repositoryMock.listActiveForUser).toHaveBeenCalledWith(USER);
      expect(repositoryMock.listForUser).not.toHaveBeenCalled();
    });

    it("passes a concrete status filter to the paginated repository", async () => {
      repositoryMock.listForUser.mockResolvedValue([]);
      repositoryMock.countForUser.mockResolvedValue(0);

      await expect(
        service.listGenerations(USER, { limit: 2, cursor: null, status: "succeeded", mode: "video" }),
      ).resolves.toEqual({
        generations: [],
        nextCursor: null,
        total: 0,
      });
      expect(repositoryMock.listForUser).toHaveBeenCalledWith(USER, 3, null, "succeeded", "video");
    });
  });

  describe("deleteGeneration", () => {
    const finished: Generation = {
      ...pending,
      status: "succeeded",
      outputAssetId: OUTPUT,
      completedAt: "2026-11-26T09:01:00.000Z",
    };

    it("preserves the terminal record until the worker completes settlement", async () => {
      repositoryMock.findForUser.mockResolvedValue({ ...finished, reconcileAfter: finished.completedAt });
      await expect(service.deleteGeneration(USER, finished.id)).rejects.toMatchObject({ status: 409 });
      expect(repositoryMock.deleteFinishedForUser).not.toHaveBeenCalled();
    });

    it("removes a finished generation and its output asset", async () => {
      repositoryMock.findForUser.mockResolvedValue(finished);
      repositoryMock.deleteFinishedForUser.mockResolvedValue(finished);

      await expect(service.deleteGeneration(USER, finished.id)).resolves.toBeUndefined();

      expect(repositoryMock.deleteFinishedForUser).toHaveBeenCalledWith(USER, finished.id, {});
      expect(mediaMock.deleteOwnedAsset).toHaveBeenCalledWith(USER, OUTPUT, {});
    });

    it("does not look for an output when a failed generation has none", async () => {
      const failed: Generation = { ...finished, status: "failed", outputAssetId: null };
      repositoryMock.findForUser.mockResolvedValue(failed);
      repositoryMock.deleteFinishedForUser.mockResolvedValue(failed);

      await service.deleteGeneration(USER, failed.id);

      expect(mediaMock.deleteOwnedAsset).not.toHaveBeenCalled();
    });

    it("refuses a generation that is still active", async () => {
      repositoryMock.findForUser.mockResolvedValue(pending);

      await expect(service.deleteGeneration(USER, pending.id)).rejects.toMatchObject({ status: 409 });
      expect(repositoryMock.deleteFinishedForUser).not.toHaveBeenCalled();
    });

    it("reports an unknown generation", async () => {
      repositoryMock.findForUser.mockResolvedValue(null);

      await expect(service.deleteGeneration(USER, pending.id)).rejects.toMatchObject({ status: 404 });
      expect(repositoryMock.deleteFinishedForUser).not.toHaveBeenCalled();
    });

    it("reports a generation that finished before the delete", async () => {
      repositoryMock.findForUser.mockResolvedValue(finished);
      repositoryMock.deleteFinishedForUser.mockResolvedValue(null);

      await expect(service.deleteGeneration(USER, finished.id)).rejects.toMatchObject({ status: 404 });
      expect(mediaMock.deleteOwnedAsset).not.toHaveBeenCalled();
    });
  });

  describe("createGeneration", () => {
    it("rejects an unsupported provider size before creating a hold", async () => {
      catalogMock.getStoredModel.mockResolvedValueOnce({ providerModelKey: "vendor:model", presets: [] });
      await expect(service.createGeneration(USER, KEY, request)).rejects.toMatchObject({ status: 422 });
      expect(billingMock.reserve).not.toHaveBeenCalled();
      expect(repositoryMock.insert).not.toHaveBeenCalled();
    });

    it("rejects a price increase before inserting the job or holding money", async () => {
      await expect(service.createGeneration(USER, KEY, { ...request, maxPriceMicros: 509999 })).rejects.toMatchObject({
        status: 409,
      });
      expect(repositoryMock.insert).not.toHaveBeenCalled();
      expect(billingMock.reserve).not.toHaveBeenCalled();
    });

    it("propagates reservation failure to roll back the transaction", async () => {
      billingMock.reserve.mockRejectedValue(new Error("connection lost"));
      await expect(service.createGeneration(USER, KEY, request)).rejects.toThrow("connection lost");
      expect(repositoryMock.removeUnpaid).not.toHaveBeenCalled();
    });

    it("quotes with the input kinds, records the job, holds the price and makes it due", async () => {
      const view = await service.createGeneration(USER, KEY, request);

      expect(pricingMock.calculateQuote).toHaveBeenCalledWith(
        {
          kind: "create",
          modelId: "runware:kling",
          settings: { ...settings, inputs: ["image"] },
          quantity: 1,
        },
        [expect.objectContaining({ kind: "image" })],
      );
      expect(repositoryMock.insert).toHaveBeenCalledWith(
        expect.objectContaining({ userId: USER, idempotencyKey: KEY, modelId: MODEL, quote }),
        expect.anything(),
      );
      expect(billingMock.reserve).toHaveBeenCalledWith(
        {
          userId: USER,
          generationId: pending.id,
          amountMicros: 510_000,
        },
        expect.anything(),
      );
      expect(repositoryMock.markDue).toHaveBeenCalledWith(pending.id, expect.anything());
      expect(view).toMatchObject({ id: pending.id, status: "queued", priceMicros: 510_000, currency: "USD" });
    });

    it("rejects reuse of a key for a different submission", async () => {
      repositoryMock.findByIdempotencyKey.mockResolvedValue({ ...due, requestHash: "other" });
      await expect(service.createGeneration(USER, KEY, request)).rejects.toMatchObject({ status: 409 });
      expect(billingMock.reserve).not.toHaveBeenCalled();
    });
    it("returns the first generation for a repeated key without quoting again", async () => {
      repositoryMock.findByIdempotencyKey.mockResolvedValue(due);

      await service.createGeneration(USER, KEY, request);

      expect(pricingMock.calculateQuote).not.toHaveBeenCalled();
      expect(billingMock.reserve).not.toHaveBeenCalled();
    });

    it("finishes admitting a repeated key whose price was never held", async () => {
      repositoryMock.findByIdempotencyKey.mockResolvedValue(pending);

      await service.createGeneration(USER, KEY, request);

      expect(pricingMock.calculateQuote).not.toHaveBeenCalled();
      expect(billingMock.reserve).toHaveBeenCalledOnce();
    });

    it("rolls back insufficient funds without a separate delete", async () => {
      billingMock.reserve.mockRejectedValue({ status: 402 });

      await expect(service.createGeneration(USER, KEY, request)).rejects.toMatchObject({ status: 402 });
      expect(repositoryMock.removeUnpaid).not.toHaveBeenCalled();
      expect(repositoryMock.markDue).not.toHaveBeenCalled();
    });

    it("answers 422 when an input is still uploading", async () => {
      mediaMock.getVisibleAssets.mockResolvedValue([]);

      await expect(service.createGeneration(USER, KEY, request)).rejects.toMatchObject({ status: 422 });
      expect(repositoryMock.insert).not.toHaveBeenCalled();
    });
  });

  it("reports another user's generation as not found", async () => {
    repositoryMock.findForUser.mockResolvedValue(null);

    await expect(service.getGeneration(USER, pending.id)).rejects.toMatchObject({ status: 404 });
  });

  it("finds the generation that produced an asset", async () => {
    repositoryMock.findByOutputAssetForUser.mockResolvedValue(pending);
    mediaMock.getVisibleAssets.mockResolvedValue([
      { id: ASSET, kind: "image", url: "https://cdn.test/asset" },
      { id: OUTPUT, kind: "video", url: "https://cdn.test/output" },
    ]);

    const view = await service.getGenerationForAsset(USER, OUTPUT);

    expect(repositoryMock.findByOutputAssetForUser).toHaveBeenCalledWith(USER, OUTPUT);
    expect(view.inputs).toEqual([
      { assetId: ASSET, role: "reference_image", url: "https://cdn.test/asset", kind: "image" },
    ]);
  });

  it("reports a missing asset generation as not found", async () => {
    repositoryMock.findByOutputAssetForUser.mockResolvedValue(null);

    await expect(service.getGenerationForAsset(USER, OUTPUT)).rejects.toMatchObject({ status: 404 });
  });

  describe("interruption recovery", () => {
    it("queues only committed holds or free jobs and drops abandoned inserts without charging", async () => {
      repositoryMock.claimRecovery.mockResolvedValue([
        pending,
        { ...pending, id: "unpaid" },
        { ...pending, id: "free", quote: { ...quote, totalMicros: 0 } },
      ]);
      billingMock.cancelIfUnfunded.mockResolvedValueOnce(false);
      await service.recoverInterruptedJobs();
      expect(repositoryMock.markDue.mock.calls).toEqual([
        [pending.id, expect.anything()],
        ["free", expect.anything()],
      ]);
      expect(repositoryMock.removeUnpaid.mock.calls).toEqual([["unpaid"]]);
      expect(billingMock.reserve).not.toHaveBeenCalled();
    });

    it("only acknowledges successful settlements and retries interrupted ones", async () => {
      const success = { ...claimed, status: "succeeded" };
      const failed = { ...claimed, id: "failed", status: "failed" };
      repositoryMock.claimRecovery.mockResolvedValueOnce([success, failed]).mockResolvedValueOnce([success]);
      billingMock.capture.mockRejectedValueOnce(new Error("disconnected"));
      await service.recoverInterruptedJobs();
      expect(repositoryMock.acknowledge.mock.calls).toEqual([["failed"]]);
      expect(billingMock.release).toHaveBeenCalledWith("failed");
      await service.recoverInterruptedJobs();
      expect(repositoryMock.acknowledge.mock.calls).toEqual([["failed"], [claimed.id]]);
      expect(repositoryMock.claimDispatched).not.toHaveBeenCalled();
    });
  });

  describe("processDispatchedJob", () => {
    it("checkpoints before submission and resumes a paid attempt without needing its old input", async () => {
      const presets = [{ resolution: "720p", aspectRatio: "16:9", width: 1280, height: 720 }];
      catalogMock.getStoredModel.mockResolvedValue({ providerModelKey: "test", presets });
      repositoryMock.claimDispatched
        .mockResolvedValueOnce(claimed)
        .mockResolvedValueOnce({ ...claimed, attempts: 2, providerSubmitted: true });
      repositoryMock.checkpointSubmission.mockResolvedValue(true);
      await service.processDispatchedJob(
        claimed.id,
        provider(async (job) => {
          await job.onSubmitting?.();
          return { ok: false, code: "timeout", retryable: true };
        }),
      );
      expect(repositoryMock.checkpointSubmission).toHaveBeenCalledWith(claimed.id, 1);
      mediaMock.getVisibleAssets.mockResolvedValue([]);
      const run = vi.fn().mockResolvedValue({ ok: false, code: "busy", retryable: true });
      await service.processDispatchedJob(claimed.id, provider(run));
      expect(run).toHaveBeenCalledWith(
        expect.objectContaining({ resumeTask: true, presets, generationId: claimed.id }),
      );
      expect(mediaMock.getVisibleAssets).toHaveBeenCalledOnce();
    });

    it("removes an output if another worker took over before finish", async () => {
      repositoryMock.claimDispatched.mockResolvedValue(claimed);
      mediaMock.registerOutput.mockResolvedValue({ id: OUTPUT });
      repositoryMock.finish.mockResolvedValue(null);
      await service.processDispatchedJob(
        claimed.id,
        provider(async () => ({ ok: true, output: { contentType: "image/png", body: Buffer.from("png") } })),
      );
      expect(mediaMock.deleteOwnedAsset).toHaveBeenCalledWith(USER, OUTPUT);
      expect(billingMock.capture).not.toHaveBeenCalled();
    });

    it("ignores a completed delivery", async () => {
      repositoryMock.claimDispatched.mockResolvedValue(null);

      await expect(service.processDispatchedJob(claimed.id, provider(vi.fn()))).resolves.toBe(false);
    });

    it("releases a corrupt output without publishing or capturing", async () => {
      const output = { contentType: "image/png", body: Buffer.from("broken") };
      repositoryMock.claimDispatched.mockResolvedValue(claimed);
      mediaMock.registerOutput.mockRejectedValueOnce(Object.assign(new Error("Invalid file"), { status: 422 }));
      repositoryMock.finish.mockResolvedValue({ ...claimed, status: "failed" });

      await service.processDispatchedJob(
        claimed.id,
        provider(async () => ({ ok: true, output })),
      );

      expect(billingMock.release).toHaveBeenCalledWith(claimed.id, {});
      expect(billingMock.capture).not.toHaveBeenCalled();
      expect(mediaMock.publishOutput).not.toHaveBeenCalled();
    });

    it("publishes the output and captures the hold together", async () => {
      const output = { contentType: "image/png", body: Buffer.from("png") };
      repositoryMock.claimDispatched.mockResolvedValue(claimed);
      mediaMock.registerOutput.mockResolvedValue({ id: OUTPUT });
      repositoryMock.finish.mockResolvedValue({ ...claimed, status: "succeeded", outputAssetId: OUTPUT });

      await expect(
        service.processDispatchedJob(
          claimed.id,
          provider(async () => ({ ok: true, output })),
        ),
      ).resolves.toBe(true);

      expect(mediaMock.registerOutput).toHaveBeenCalledWith(USER, output);
      expect(repositoryMock.finish).toHaveBeenCalledWith(
        claimed.id,
        1,
        {
          status: "succeeded",
          failureCode: null,
          outputAssetId: OUTPUT,
        },
        {},
      );
      expect(mediaMock.publishOutput).toHaveBeenCalledWith(OUTPUT, {});
      expect(billingMock.capture).toHaveBeenCalledWith(claimed.id, {});
    });

    it("resolves shared system presets as inputs", async () => {
      const run = vi.fn().mockResolvedValue({ ok: false, code: "bad_prompt", retryable: false });
      repositoryMock.claimDispatched.mockResolvedValue(claimed);
      mediaMock.getVisibleAssets.mockResolvedValue([{ id: ASSET, url: "https://cdn.test/shared" }]);

      await service.processDispatchedJob(claimed.id, provider(run));

      expect(mediaMock.getVisibleAssets).toHaveBeenCalledWith(USER, [ASSET]);
      expect(run).toHaveBeenCalledWith(
        expect.objectContaining({
          inputs: [{ assetId: ASSET, role: "reference_image", url: "https://cdn.test/shared" }],
        }),
      );
    });

    it("queues a retryable failure again", async () => {
      repositoryMock.claimDispatched.mockResolvedValue(claimed);

      await service.processDispatchedJob(
        claimed.id,
        provider(async () => ({ ok: false, code: "busy", retryable: true })),
      );

      expect(repositoryMock.requeue).toHaveBeenCalledWith(claimed.id, 1, 30, "busy", expect.anything());
      expect(billingMock.release).not.toHaveBeenCalled();
    });

    it("fails and refunds a job on its last attempt", async () => {
      const last = { ...claimed, attempts: 3 };
      repositoryMock.claimDispatched.mockResolvedValue(last);
      repositoryMock.finish.mockResolvedValue({ ...last, status: "failed", failureCode: "provider_error" });

      await service.processDispatchedJob(
        claimed.id,
        provider(async () => {
          throw new Error("timeout");
        }),
      );

      expect(repositoryMock.finish).toHaveBeenCalledWith(
        last.id,
        3,
        {
          status: "failed",
          failureCode: "provider_error",
          outputAssetId: null,
        },
        {},
      );
      expect(billingMock.release).toHaveBeenCalledWith(last.id, {});
    });

    it("fails a reclaimed job past its attempts without running it", async () => {
      const run = vi.fn();
      repositoryMock.claimDispatched.mockResolvedValue({ ...claimed, attempts: 4 });
      repositoryMock.finish.mockResolvedValue({ ...claimed, status: "failed", failureCode: "attempts_exhausted" });

      await service.processDispatchedJob(claimed.id, provider(run));

      expect(run).not.toHaveBeenCalled();
      expect(billingMock.release).toHaveBeenCalledWith(claimed.id, {});
    });

    it("leaves settlement to the worker that holds the job now", async () => {
      repositoryMock.claimDispatched.mockResolvedValue(claimed);
      repositoryMock.finish.mockResolvedValue(null);

      await service.processDispatchedJob(
        claimed.id,
        provider(async () => ({ ok: false, code: "bad_prompt", retryable: false })),
      );

      expect(billingMock.release).not.toHaveBeenCalled();
    });
  });
});
