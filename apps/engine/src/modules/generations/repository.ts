import type { PendingGeneration } from "@aquile/contracts/generations";
import type { Transaction } from "@/infra/database/types";
import { pageRow } from "@/shared/utils";
import { query } from "@/infra/database";
import type { Generation, GenerationRow, GenerationStatus, NewGeneration, Outcome } from "./types";
import { mapGenerationRow } from "./utils";

const columns = `
  id,
  user_id,
  idempotency_key,request_hash,
  kind,
  prompt,
  model_id,
  settings,
  inputs,
  quote,
  status,
  failure_code,
  output_asset_id,
  attempts,
  provider_submitted,
  reconcile_after,
  run_after,
  created_at,
  completed_at
`;

function first(rows: GenerationRow[]): Generation | null {
  return rows[0] ? mapGenerationRow(rows[0]) : null;
}

/** Record a generation that is not due yet; null when the user already sent this idempotency key. */
export async function insert(generation: NewGeneration): Promise<Generation | null> {
  const rows = await query<GenerationRow>(
    `with receipt as (
 insert into generation_receipts(user_id,idempotency_key,generation_id) values ($2,$3,$1)
 on conflict(user_id,idempotency_key) do nothing returning generation_id)
 insert into generations (id, user_id, idempotency_key, kind, prompt, model_id, settings, inputs, quote, reconcile_after,request_hash)
 select generation_id,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9::jsonb,now()+interval '2 minutes',$10 from receipt
     on conflict (user_id, idempotency_key) do nothing
     returning ${columns}`,
    [
      generation.id,
      generation.userId,
      generation.idempotencyKey,
      generation.kind,
      generation.prompt,
      generation.modelId,
      JSON.stringify(generation.settings),
      JSON.stringify(generation.inputs),
      JSON.stringify(generation.quote),
      generation.requestHash,
    ],
  );

  return first(rows);
}

export async function findByIdempotencyKey(userId: string, idempotencyKey: string): Promise<Generation | null> {
  return first(
    await query<GenerationRow>(`select ${columns} from generations where user_id = $1 and idempotency_key = $2`, [
      userId,
      idempotencyKey,
    ]),
  );
}

export async function findForUser(userId: string, id: string): Promise<Generation | null> {
  return first(
    await query<GenerationRow>(`select ${columns} from generations where user_id = $1 and id = $2`, [userId, id]),
  );
}

/** The generation that produced one of a user's assets, if any. */
export async function findByOutputAssetForUser(userId: string, assetId: string): Promise<Generation | null> {
  return first(
    await query<GenerationRow>(
      `select ${columns}
       from generations
       where user_id = $1 and output_asset_id = $2 and status = 'succeeded'`,
      [userId, assetId],
    ),
  );
}

/** Remove one finished generation of a user; an active one is left for the worker. */
export async function deleteFinishedForUser(userId: string, id: string, tx: Transaction): Promise<Generation | null> {
  return first(
    await tx.query<GenerationRow>(
      `with removed as (
 delete from generations where user_id=$1 and id=$2 and status in ('succeeded','failed') and reconcile_after is null
 returning ${columns}
 ), retained as (
 update generation_receipts r set expires_at=now()+interval '7 days'
 from removed where r.user_id=removed.user_id and r.idempotency_key=removed.idempotency_key)
 select * from removed`,
      [userId, id],
    ),
  );
}

export async function expireReceipts() {
  await query("delete from generation_receipts where expires_at<=now()");
}

/** A single snapshot prevents a job finishing between two reads from appearing twice or disappearing. */
export async function historyForUser(userId: string, mode: string, limit: number): Promise<Generation[]> {
  const rows = await query<GenerationRow & { boundary: string }>(
    `select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as boundary, ${columns} from generations
       where user_id = $1 and settings->>'mode' = $2
         and status in ('queued', 'running') and run_after is not null
     union all
     (select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as boundary, ${columns} from generations
       where user_id = $1 and settings->>'mode' = $2
         and status = 'succeeded' and output_asset_id is not null
       order by created_at desc, id desc limit $3)
     order by created_at desc, id desc`,
    [userId, mode, limit],
  );
  return rows.map((row) => pageRow(mapGenerationRow(row), row.boundary));
}

/** Every queued or running generation for a user; active polling never paginates. */
export async function listActiveForUser(userId: string): Promise<Generation[]> {
  const rows = await query<GenerationRow>(
    `select ${columns}
     from generations
     where user_id = $1
       and status in ('queued', 'running')
       and run_after is not null
     order by created_at desc, id desc`,
    [userId],
  );

  return rows.map(mapGenerationRow);
}

/** A user's generations, newest first, starting after the generation a previous page ended on. */
export async function listForUser(
  userId: string,
  limit: number,
  afterId: string | null,
  status: GenerationStatus | null,
  mode: string | null,
): Promise<Generation[]> {
  const rows = await query<GenerationRow & { boundary: string }>(
    `select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as boundary, ${columns}
     from generations
     where user_id = $1
       and (
         $3::text is null
         or (created_at, id) < (split_part($3,'~',2)::timestamptz, split_part($3,'~',1)::uuid)
       )
       and ($4::text is null or status = $4)
       and ($5::text is null or settings->>'mode' = $5)
       and (status <> 'succeeded' or output_asset_id is not null)
     order by created_at desc, id desc
     limit $2`,
    [userId, limit, afterId, status, mode],
  );

  return rows.map((row) => pageRow(mapGenerationRow(row), row.boundary));
}

/** How many generations match the same filters as `listForUser`, ignoring the page. */
export async function countForUser(
  userId: string,
  status: GenerationStatus | null,
  mode: string | null,
): Promise<number> {
  const rows = await query<{ count: number }>(
    `select count(*)::int as count
     from generations
     where user_id = $1
       and ($2::text is null or status = $2)
       and ($3::text is null or settings->>'mode' = $3)
       and (status <> 'succeeded' or output_asset_id is not null)`,
    [userId, status, mode],
  );

  return rows[0]?.count ?? 0;
}

/** Make a generation due once its price is held. */
export async function markDue(id: string): Promise<Generation | null> {
  return first(
    await query<GenerationRow>(
      `update generations
       set run_after = coalesce(run_after, now()),
           reconcile_after = case when run_after is null then null else reconcile_after end
       where id = $1 returning ${columns}`,
      [id],
    ),
  );
}

/** Drop a generation whose price could not be held; a due one is never removed. */
export async function removeUnpaid(id: string): Promise<void> {
  await query(
    `with unpaid as (delete from generations where id=$1 and status='queued' and run_after is null returning user_id,idempotency_key)
 delete from generation_receipts using unpaid where generation_receipts.user_id=unpaid.user_id and generation_receipts.idempotency_key=unpaid.idempotency_key`,
    [id],
  );
}

/** Claim interrupted work separately: a terminal job must never re-enter inference. */
export async function claimRecovery(limit: number): Promise<Generation[]> {
  const rows = await query<GenerationRow>(
    `update generations set reconcile_after = now() + interval '1 minute'
     where id in (
       select id from generations where reconcile_after <= now()
       order by reconcile_after limit $1 for update skip locked
     ) returning ${columns}`,
    [limit],
  );
  return rows.map(mapGenerationRow);
}

export async function acknowledge(id: string): Promise<void> {
  await query("update generations set reconcile_after = null where id = $1 and status in ('succeeded','failed')", [id]);
}

export async function renewLease(id: string, attempt: number, seconds: number): Promise<void> {
  await query(
    `update generations set lease_expires_at = now() + make_interval(secs => $3)
     where id = $1 and status = 'running' and attempts = $2`,
    [id, attempt, seconds],
  );
}

/** Only the current worker can cross the paid provider boundary, and only once. */
export async function checkpointSubmission(id: string, attempt: number): Promise<boolean> {
  const rows = await query(
    `update generations set provider_submitted = true
     where id = $1 and status = 'running' and attempts = $2 and not provider_submitted
     returning id`,
    [id, attempt],
  );
  return rows.length === 1;
}

/**
 * Lease the oldest due job: a queued one whose time has come, or a running
 * one whose lease ran out because its worker stopped. Each claim counts an attempt.
 */
export async function claimNext(leaseSeconds: number): Promise<Generation | null> {
  return first(
    await query<GenerationRow>(
      `update generations
       set status = 'running',
           attempts = attempts + 1,
           lease_expires_at = now() + make_interval(secs => $1)
       where id = (
         select id
         from generations
         where (status = 'queued' and run_after <= now())
            or (status = 'running' and lease_expires_at < now())
         order by run_after
         limit 1
         for update skip locked
       )
       returning ${columns}`,
      [leaseSeconds],
    ),
  );
}

/** Put a failed attempt back in the queue; ignored when another worker has claimed the job since. */
export async function requeue(id: string, attempt: number, delaySeconds: number): Promise<void> {
  await query(
    `update generations
     set status = 'queued', run_after = now() + make_interval(secs => $3), lease_expires_at = null
     where id = $1 and status = 'running' and attempts = $2`,
    [id, attempt, delaySeconds],
  );
}

/** Close a claimed attempt; null when another worker has claimed the job since. */
export async function finish(
  id: string,
  attempt: number,
  outcome: Outcome,
  tx: Transaction,
): Promise<Generation | null> {
  return first(
    await tx.query<GenerationRow>(
      `update generations
       set status = $3, failure_code = $4, output_asset_id = $5, completed_at = now(), lease_expires_at = null,
           reconcile_after = now() + interval '30 seconds'
       where id = $1 and status = 'running' and attempts = $2
       returning ${columns}`,
      [id, attempt, outcome.status, outcome.failureCode, outcome.outputAssetId],
    ),
  );
}

export async function listByIdsForUser(userId: string, ids: string[]): Promise<(PendingGeneration | Generation)[]> {
  const rows = await query<{ id: string; status: PendingGeneration["status"]; finished: GenerationRow | null }>(
    `select id,status,
 case when status in ('succeeded','failed') then to_jsonb(g) end as finished
 from generations g where user_id=$1 and id=any($2::uuid[])`,
    [userId, ids],
  );
  return rows.map((row) => (row.finished ? mapGenerationRow(row.finished) : { id: row.id, status: row.status }));
}
