import { databaseTiming } from "./timing";
import { claimSchedule } from "./schedule";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { query, disconnect, transaction } from "./index";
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
      await query(
        "alter table generations add column provider_submitted boolean default false, add column reconcile_after timestamptz",
      );
      await query(migration("20261221150000_cleanup"));
      const claims = await Promise.all([claimSchedule("catalog", 60000), claimSchedule("catalog", 60000)]);
      expect(claims.filter(Boolean)).toHaveLength(1);
      const user = randomUUID(),
        model = randomUUID();
      await query("insert into users values($1)", [user]);
      await query("insert into generation_models values($1,'model')", [model]);
      await query(
        "insert into favorite_assets select $1,gen_random_uuid(),now()+i*interval '1 microsecond' from generate_series(1,3)i",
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
      const submissions = await Promise.all([jobs.insert(job), jobs.insert({ ...job, id: randomUUID() })]);
      const accepted = submissions.find(Boolean)!;
      expect(submissions.filter(Boolean)).toHaveLength(1);
      const timing = { queries: 0, queryMs: 0, acquireMs: 0 };
      expect(await databaseTiming.run(timing, () => jobs.listByIdsForUser(user, [accepted.id]))).toEqual([
        { id: accepted.id, status: "queued" },
      ]);
      expect(timing.queries).toBe(1);
      await query("update generations set run_after=now()");
      const claimed = await Promise.all([jobs.claimNext(60), jobs.claimNext(60)]);
      expect(claimed.filter(Boolean)).toHaveLength(1);
      await expect(
        transaction(async (tx) => {
          await jobs.finish(accepted.id, 1, { status: "failed", failureCode: "failed", outputAssetId: null }, tx);
          throw Error("ledger failed");
        }),
      ).rejects.toThrow("ledger failed");
      expect((await jobs.findForUser(user, accepted.id))?.status).toBe("running");
      await query("update generations set status='failed',reconcile_after=null");
      await transaction((tx) => jobs.deleteFinishedForUser(user, accepted.id, tx));
      expect(await jobs.insert(job)).toBeNull();
      const ready = randomUUID();
      await query(
        "insert into media_assets(id,owner_user_id,storage_key,created_at,kind,origin,content_type,size_bytes) values($1,$2,'ready',now()-interval '1 day','image','uploaded','image/png',10)",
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
        storageKey: "stage",
        sizeBytes: 10,
      });
      expect(output.completedAt).toBeNull();
      await transaction(async (tx) => {
        expect(await media.publishOutput(output.id, tx)).toBe(true);
      });
      expect((await media.findById(output.id))?.completedAt).toBeTruthy();
      const file = randomUUID();
      await query(
        "insert into media_assets(id,owner_user_id,storage_key,created_at) values($1,$2,'test',now()-interval '1 day')",
        [file, user],
      );
      expect(await media.claimDeletions(60, 10)).toEqual([{ id: file, storageKey: "test" }]);
      expect(await media.markCompleted(file, 10)).toBeNull();
      await query("update media_deletions set retry_after=now()");
      expect(await media.claimDeletions(60, 10)).toHaveLength(1);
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
