import { bySlug } from "@/modules/catalog/manifest";
import { catalog } from "@/modules/catalog";
import { pricing, type Quote } from "@/modules/pricing";
import { fake } from "@/modules/fake";
import { createGeneration, processDispatchedJob, runWorker } from "@/modules/generations/service";
import * as storage from "@/infra/storage";
import { startQueue, stopQueue, enqueueGeneration } from "@/infra/queue";
import { databaseTiming } from "./timing";
import { auditSettlements, claimPendingCheckouts } from "@/modules/billing/repository";
import { heartbeat, workerAvailable } from "./schedule";
import { execFileSync } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { query, disconnect, transaction } from "./index";
import { transaction as checkoutFixture, USER as paymentUser } from "@/modules/billing/providers/paddle.fixture";
import { handlePaddleWebhook } from "@/modules/billing/service";
import { billing } from "@/modules/billing";
import * as favorites from "@/modules/favorites/repository";
import * as media from "@/modules/media/repository";
import * as jobs from "@/modules/generations/repository";
import { toPage, parsePageQuery } from "@/shared/utils";
import type { NewGeneration } from "@/modules/generations/types";

// Run against an empty disposable container, never a configured application database.
it.runIf(process.env.TEST_POSTGRES === "1")(
  "preserves page boundaries, submission receipts and durable cleanup",
  async () => {
    const docker = (...args: string[]) => execFileSync("docker", args, { encoding: "utf8" }).trim();
    const password = randomUUID();
    const id = docker(
      "run",
      "--rm",
      "-d",
      "-p",
      "127.0.0.1::5432",
      "-e",
      "POSTGRES_PASSWORD=" + password,
      "postgres:16-alpine",
    );
    try {
      const port = docker("port", id, "5432/tcp").split(":").at(-1);
      vi.stubEnv("DATABASE_URL", `postgres://postgres:${password}@127.0.0.1:${port}/postgres`);
      await vi.waitFor(() => query("select 1"), { timeout: 20000, interval: 250 });
      await query(`create table users(id uuid primary key);
 create table favorite_assets(user_id uuid,asset_id uuid,created_at timestamptz default now(),primary key(user_id,asset_id));
 create table media_assets(id uuid primary key,owner_user_id uuid,storage_key text,created_at timestamptz default now(),completed_at timestamptz,kind text,origin text,content_type text,size_bytes bigint,width int,height int,duration_ms int,aspect_ratio text);
 create table generation_models(id uuid primary key,name text);
 create table templates(id uuid primary key);`);
      const migration = (name: string) =>
        readFileSync(new URL("../supabase/migrations/" + name + ".sql", import.meta.url), "utf8");
      await query(migration("20261126150000_generations"));
      await query(migration("20261126150100_transactions"));
      await query(migration("20261214130000_payments"));
      await query(migration("20261216130000_paddle_webhooks_and_reversals"));
      await query(migration("20261221100000_paddle_adjustments"));

      await query("create table notifications(generation_id uuid)");
      await query(migration("20261221102000_generation_recovery"));
      await query(migration("20261221150000_cleanup"));
      await query(migration("20270127120000_generation_dispatch"));
      // Simulate an installation that recorded only the initial dispatch columns.
      await query("alter table generations add column deployment text not null default 'production'");
      const completeDispatch = migration("20270127121000_complete_generation_dispatch");
      await query(completeDispatch);
      // A database that already received all additions must also upgrade cleanly.
      await query(completeDispatch);
      await query(migration("20270129120000_protect_ledger"));
      await query(migration("20270130120000_single_generation_queue"));
      await query(migration("20270130121000_scope_generation_receipts"));
      await query(migration("20261208120000_media_assets_favorite"));
      await query(migration("20270130122000_retire_superseded_state"));
      await verifyPaymentReplay();
      const user = randomUUID(),
        model = randomUUID();
      await query("insert into users values($1)", [user]);
      await query("insert into generation_models values($1,'model')", [model]);
      await query(
        `with shared as (
           insert into media_assets (id, storage_key, completed_at, created_at)
           select gen_random_uuid(), 'shared/' || i, now(), now()+i*interval '1 microsecond' from generate_series(1,3)i
           returning id, created_at
         )
         insert into favorite_assets select $1,id,created_at from shared`,
        [user],
      );
      const rows = await favorites.listForUser(user, 3, null);
      const page = toPage(
        rows.map((row) => ({ ...row, id: row.assetId })),
        2,
      );
      expect(parsePageQuery({ cursor: page.nextCursor }).ok).toBe(true);
      await favorites.remove(user, rows[1].assetId);
      expect((await favorites.listForUser(user, 2, page.nextCursor)).map((x) => x.assetId)).toEqual([rows[2].assetId]);
      const job = {
        id: randomUUID(),
        userId: user,
        idempotencyKey: "retry",
        kind: "create",
        modelId: model,
        inputs: [],
        settings: { mode: "video" },
        quote: {},
        requestHash: "hash",
      } as unknown as NewGeneration;
      await verifyLedgerConcurrency(job);
      await heartbeat("development");
      expect(await workerAvailable("development")).toBe(true);
      expect(await workerAvailable("production")).toBe(false);
      await query("update worker_heartbeats set last_seen = now() - interval '2 minutes'");
      expect(await workerAvailable("development")).toBe(false);

      await query(
        `insert into payments (user_id, provider, provider_transaction_id, status, amount_micros,
           amount_cents, currency, paddle_environment, check_after)
         select $1, 'paddle', env, 'created', 1000000, 100, 'USD', env, now()
         from unnest(array['production', 'sandbox']) as env`,
        [user],
      );
      const checkouts = await Promise.all([claimPendingCheckouts(), claimPendingCheckouts()]);
      expect(checkouts.flat()).toEqual([{ transactionId: "sandbox", userId: user, amountCents: 100 }]);

      await verifyQueueTransaction(job);

      const submissions = await Promise.all([jobs.insert(job), jobs.insert({ ...job, id: randomUUID() })]);
      const accepted = submissions.find(Boolean)!;
      expect(submissions.filter(Boolean)).toHaveLength(1);
      vi.stubEnv("NODE_ENV", "production");
      const otherDeployment = await jobs.insert({ ...job, id: randomUUID() });
      expect(otherDeployment?.id).toBeTruthy();
      await jobs.removeUnpaid(otherDeployment!.id);
      vi.stubEnv("NODE_ENV", "test");
      expect(await jobs.insert({ ...job, id: randomUUID() })).toBeNull();
      const timing = { queries: 0, queryMs: 0, acquireMs: 0 };
      expect(await databaseTiming.run(timing, () => jobs.listByIdsForUser(user, [accepted.id]))).toEqual([
        { id: accepted.id, status: "queued" },
      ]);
      expect(timing.queries).toBe(1);
      await query("update generations set run_after=now()");
      const claim = () => jobs.claimDispatched(accepted.id, "development", 60);
      const claimed = await Promise.allSettled([claim(), claim()]);
      expect(claimed.filter((result) => result.status === "fulfilled" && result.value)).toHaveLength(1);
      await expect(
        transaction(async (tx) => {
          await jobs.finish(accepted.id, 1, { status: "failed", failureCode: "failed", outputAssetId: null }, tx);
          throw Error("ledger failed");
        }),
      ).rejects.toThrow("ledger failed");
      expect((await jobs.findForUser(user, accepted.id))?.status).toBe("running");
      const finished = await transaction((tx) =>
        jobs.finish(accepted.id, 1, { status: "failed", failureCode: "failed", outputAssetId: null }, tx),
      );
      expect(finished?.reconcileAfter).toBeNull();

      const firstPage = await jobs.historyForUser(user, "video", 10);
      const completed = await jobs.listForUser(user, 10, null, "completed", "video");

      expect(firstPage).toMatchObject([{ id: accepted.id, status: "failed" }]);
      expect(completed).toMatchObject([{ id: accepted.id, status: "failed" }]);
      expect(await jobs.countForUser(user, "completed", "video")).toBe(1);
      expect(await jobs.countForUser(user, "completed", "image")).toBe(0);

      expect(await jobs.claimRecovery(10)).toEqual([]);
      expect(await transaction((tx) => jobs.deleteFinishedForUser(user, accepted.id, tx))).toBeTruthy();
      expect(await jobs.insert(job)).toBeNull();
      const ready = randomUUID();
      await query(
        "insert into media_assets(id,owner_user_id,storage_key,created_at,kind,origin,content_type,size_bytes) values($1,$2,'development/ready',now()-interval '1 day','image','uploaded','image/png',10)",
        [ready, user],
      );
      await media.markCompleted(ready, 10);
      await favorites.add(user, ready);
      expect(await media.listForOwner(user, 10, null, null, null)).toMatchObject([{ id: ready, isFavorite: true }]);
      const output = await media.insert({
        id: randomUUID(),
        ownerUserId: user,
        kind: "image",
        origin: "generated",
        contentType: "image/png",
        storageKey: "development/stage",
        sizeBytes: 10,
      });
      expect(output.completedAt).toBeNull();
      await transaction(async (tx) => {
        expect(await media.publishOutput(output.id, tx)).toBe(true);
      });
      expect((await media.findById(output.id))?.completedAt).toBeTruthy();
      const liveFile = randomUUID();
      await query(
        "insert into media_assets(id,owner_user_id,storage_key,created_at) values($1,$2,'production/keep',now()-interval '1 day')",
        [liveFile, user],
      );
      const file = randomUUID();
      await query(
        "insert into media_assets(id,owner_user_id,storage_key,created_at) values($1,$2,'development/test',now()-interval '1 day')",
        [file, user],
      );
      expect(await media.claimDeletions(60, 10)).toEqual([{ id: file, storageKey: "development/test" }]);
      expect(await media.markCompleted(file, 10)).toBeNull();
      await query("update media_deletions set retry_after=now()");
      expect(await media.claimDeletions(60, 10)).toHaveLength(1);
      expect(await query("select id from media_assets where id=$1", [liveFile])).toHaveLength(1);
      await media.acknowledgeDeletion(file);
      expect(await media.claimDeletions(60, 10)).toHaveLength(0);
    } finally {
      await disconnect();
      vi.unstubAllEnvs();
      docker("stop", "-t", "1", id);
    }
  },
  60000,
);

async function verifyLedgerConcurrency(template: NewGeneration) {
  const userId = randomUUID();
  await query("insert into users values ($1)", [userId]);

  const credit = { userId, amountMicros: 1000, reference: randomUUID() };
  await Promise.all([billing.topUp(credit), billing.topUp(credit)]);
  expect(await billing.getBalance(userId)).toMatchObject({ availableMicros: 1000, reservedMicros: 0 });

  const holds = [randomUUID(), randomUUID()].map((generationId) => ({
    userId,
    generationId,
    amountMicros: 700,
  }));

  for (const hold of holds) {
    await jobs.insert({ ...template, userId, id: hold.generationId, idempotencyKey: hold.generationId });
  }

  const results = await Promise.allSettled(holds.map((hold) => billing.reserve(hold)));
  const winner = results.findIndex((result) => result.status === "fulfilled");
  expect(winner).toBeGreaterThanOrEqual(0);
  expect(results[1 - winner]).toMatchObject({ status: "rejected", reason: { status: 402 } });

  const hold = holds[winner];
  await billing.reserve(hold);
  expect(await billing.getBalance(userId)).toMatchObject({ availableMicros: 300, reservedMicros: 700 });

  await Promise.all([billing.capture(hold.generationId), billing.release(hold.generationId)]);
  const settlements = await query<{ type: string }>(
    "select type from transactions where user_id = $1 and type in ('capture', 'release')",
    [userId],
  );

  expect(settlements).toHaveLength(1);
  expect(await auditSettlements()).toEqual({ mismatches: 0, overdue: 0 });
  await expect(query("update transactions set amount_micros=1 where user_id=$1", [userId])).rejects.toMatchObject({
    code: "23514",
  });
  await expect(query("delete from transactions where user_id=$1", [userId])).rejects.toMatchObject({ code: "23514" });
  expect(await billing.getBalance(userId)).toMatchObject({
    availableMicros: settlements[0].type === "capture" ? 300 : 1000,
    reservedMicros: 0,
  });

  await query("delete from generations where user_id = $1", [userId]);
}

async function verifyPaymentReplay() {
  const secret = randomUUID();
  vi.stubEnv("PADDLE_WEBHOOK_SECRET", secret);
  vi.stubEnv("PADDLE_API_KEY", "pdl_sdbx_local_fixture");
  vi.stubEnv("PADDLE_ENVIRONMENT", "sandbox");
  vi.stubEnv("PADDLE_PRODUCT_ID", "pro_1");
  await query("insert into users values ($1)", [paymentUser]);

  function delivery(eventId: string, eventType: string, data: unknown) {
    const raw = JSON.stringify({
      event_id: eventId,
      event_type: eventType,
      occurred_at: new Date().toISOString(),
      data,
    });
    const timestamp = Math.floor(Date.now() / 1000);
    const digest = createHmac("sha256", secret)
      .update(timestamp + ":" + raw)
      .digest("hex");
    const signature = "ts=" + timestamp + ";h1=" + digest;
    return () => handlePaddleWebhook(raw, signature);
  }

  const refund = {
    id: "adj_refund",
    transaction_id: "txn_1",
    currency_code: "USD",
    action: "refund",
    status: "approved",
    totals: { total: "120" },
    items: [
      {
        id: "adj_item",
        amount: "120",
        item_id: "balance",
        type: "partial",
        totals: { subtotal: "100", tax: "20", total: "120" },
      },
    ],
  };

  await delivery("evt_refund", "adjustment.created", refund)();
  expect(await billing.getBalance(paymentUser)).toMatchObject({ availableMicros: 0 });

  const complete = delivery("evt_paid", "transaction.completed", checkoutFixture());
  await Promise.all([complete(), complete()]);
  await delivery("evt_repeat", "transaction.completed", checkoutFixture())();
  expect(await billing.getBalance(paymentUser)).toMatchObject({ availableMicros: 4_000_000 });

  const dispute = { ...refund, action: "chargeback", id: "adj_dispute" };
  await delivery("evt_dispute", "adjustment.created", dispute)();
  expect(await billing.getBalance(paymentUser)).toMatchObject({ availableMicros: 3_000_000 });

  await delivery("evt_reversed", "adjustment.updated", { ...dispute, status: "reversed" })();
  await delivery("evt_stale", "adjustment.updated", dispute)();
  expect(await billing.getBalance(paymentUser)).toMatchObject({ availableMicros: 4_000_000 });
}

async function verifyQueueTransaction(template: NewGeneration) {
  const boss = await startQueue(true);

  const userId = randomUUID();
  const id = randomUUID();
  const job = { ...template, userId, id, idempotencyKey: id };
  try {
    await query("insert into users values ($1)", [userId]);
    await billing.topUp({ userId, amountMicros: 500, reference: id });

    vi.stubEnv("NODE_ENV", "production");
    expect(await billing.getBalance(userId)).toMatchObject({ availableMicros: 0, reservedMicros: 0 });
    vi.stubEnv("NODE_ENV", "test");

    async function submit(rollback: boolean) {
      return transaction(async (tx) => {
        await jobs.insert(job, tx);
        await billing.reserve({ userId, generationId: id, amountMicros: 300 }, tx);
        await jobs.markDue(id, tx);
        const queueId = await enqueueGeneration(tx, id, "video");
        if (rollback) throw new Error("Simulated rollback");
        return queueId;
      });
    }

    await expect(submit(true)).rejects.toThrow("Simulated rollback");
    expect(await jobs.findForUser(userId, id)).toBeNull();
    expect(await billing.getBalance(userId)).toMatchObject({ availableMicros: 500, reservedMicros: 0 });
    expect(await boss.fetch("generation-video")).toEqual([]);

    const queueId = await submit(false);
    expect(queueId).not.toBe(id);
    expect(await billing.getBalance(userId)).toMatchObject({ availableMicros: 200, reservedMicros: 300 });
    expect(await jobs.claimDispatched(id, "production", 60)).toBeNull();

    const deliveries = await Promise.all([boss.fetch("generation-video"), boss.fetch("generation-video")]);
    expect(deliveries.flat()).toMatchObject([{ id: queueId, data: { generationId: id } }]);
    expect(await jobs.claimDispatched(id, "development", 60)).toMatchObject({ id, attempts: 1 });
    expect(await jobs.checkpointSubmission(id, 1)).toBe(true);
    await jobs.requeue(id, 1, 0, "busy");
    expect(await jobs.claimDispatched(id, "development", 60)).toMatchObject({
      attempts: 2,
      providerSubmitted: true,
      submittedAt: expect.any(String),
    });
    const attempts = await query(
      "select outcome, error_code, resumed from generation_attempts where generation_id=$1 order by attempt",
      [id],
    );
    expect(attempts).toEqual([
      { outcome: "retry", error_code: "busy", resumed: false },
      { outcome: null, error_code: null, resumed: true },
    ]);
    // Simulate a worker dying after submission. Only the new lease holder
    // can finalize the existing task, even if the previous worker wakes up.
    await query("update generations set lease_expires_at = now() - interval '1 minute' where id = $1", [id]);
    expect(await jobs.claimDispatched(id, "production", 60)).toBeNull();
    expect(await jobs.claimDispatched(id, "development", 60)).toMatchObject({
      attempts: 3,
      providerSubmitted: true,
      submittedAt: expect.any(String),
    });
    const staleFinish = await transaction((tx) =>
      jobs.finish(id, 2, { status: "failed", failureCode: "provider_error", outputAssetId: null }, tx),
    );
    expect(staleFinish).toBeNull();
    expect(await billing.getBalance(userId)).toMatchObject({ availableMicros: 200, reservedMicros: 300 });
    await boss.complete("generation-video", queueId);
    await billing.release(id);
    await query("delete from generations where id = $1", [id]);
    await verifyWorkerFlow(userId, job.modelId);
  } finally {
    await stopQueue();
  }
}

/** Exercise submission through publication with an isolated price, model and in-memory object write. */
async function verifyWorkerFlow(userId: string, modelId: string) {
  const quote = vi
    .spyOn(pricing, "calculateQuote")
    .mockResolvedValue({ modelId, totalMicros: 100, currency: "USD" } as Quote);
  const model = vi.spyOn(catalog, "getStoredModel").mockResolvedValue({
    ...bySlug.get("nano-banana-2")!,
    id: modelId,
    providerModelKey: "vendor:model@1",
    presets: [{ resolution: "1024", aspectRatio: "1:1", width: 1024, height: 1024 }],
  });
  const write = vi.spyOn(storage, "putObject").mockResolvedValue(undefined);
  const controller = new AbortController();
  const worker = runWorker(controller.signal, fake.provider, 2);

  try {
    const key = randomUUID();
    const request = {
      modelId,
      kind: "create",
      inputs: [],
      prompt: "a lighthouse",
      settings: {
        mode: "image",
        resolution: "1024",
        aspectRatio: "1:1",
        durationSeconds: null,
        audio: false,
        task: null,
      },
    } as const;
    const submit = () => createGeneration(userId, key, { ...request, inputs: [] });
    const [first, replay] = await Promise.all([submit(), submit()]);
    expect(first.id).toEqual(replay.id);

    await vi.waitFor(
      async () => {
        const job = await jobs.findForUser(userId, first.id);
        expect(job).toMatchObject({ status: "succeeded", attempts: 1, providerSubmitted: true });
        expect((await media.findById(job!.outputAssetId!))?.completedAt).toBeTruthy();
      },
      { timeout: 20000, interval: 250 },
    );

    expect(write).toHaveBeenCalledOnce();
    expect(await billing.getBalance(userId)).toMatchObject({ availableMicros: 400, reservedMicros: 0 });

    // Stop automatic dispatch to control redelivery after the storage failure.
    controller.abort();
    await worker;
    write.mockRejectedValueOnce(new Error("Object store offline"));
    const interrupted = await createGeneration(userId, randomUUID(), { ...request, inputs: [] });
    await expect(processDispatchedJob(interrupted.id, fake.provider)).rejects.toThrow("Object store offline");
    expect(await billing.getBalance(userId)).toMatchObject({ availableMicros: 300, reservedMicros: 100 });
    await query("update generations set lease_expires_at = now() - interval '1 minute' where id = $1", [
      interrupted.id,
    ]);
    await processDispatchedJob(interrupted.id, fake.provider);
    expect(await jobs.findForUser(userId, interrupted.id)).toMatchObject({ status: "succeeded", attempts: 2 });
    expect(await billing.getBalance(userId)).toMatchObject({ availableMicros: 300, reservedMicros: 0 });

    const rejected = await createGeneration(userId, randomUUID(), {
      ...request,
      inputs: [],
      prompt: "a lighthouse [fail]",
    });
    await processDispatchedJob(rejected.id, fake.provider);
    expect(await jobs.findForUser(userId, rejected.id)).toMatchObject({ status: "failed", outputAssetId: null });
    expect(await billing.getBalance(userId)).toMatchObject({ availableMicros: 300, reservedMicros: 0 });
    expect(write).toHaveBeenCalledTimes(3);
  } finally {
    controller.abort();
    await worker;
    write.mockRestore();
    model.mockRestore();
    quote.mockRestore();
  }
}
