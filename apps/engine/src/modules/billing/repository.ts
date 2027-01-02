import { config } from "@/infra/config";
import { pageRow } from "@/shared/utils";
import { query } from "@/infra/database";
import type { Transaction } from "@/infra/database/types";
import { toSafeInteger } from "@/shared/utils";
import type {
  Balance,
  BalanceRow,
  LedgerEntry,
  NewEntry,
  NewPayment,
  Payment,
  PaymentReversal,
  PaymentRow,
  PaymentState,
  TransactionRow,
  UsageSummary,
  UsageSummaryRow,
} from "./types";
import { mapBalanceRow, mapPaymentRow, mapTransactionRow } from "./utils";

const pool: Transaction = { query };

const columns = `
  id,
  user_id,
  generation_id,
  type,
  amount_micros,
  idempotency_key,
  created_at
`;

/** Serialise a user's balance changes until the transaction ends, so two holds never spend the same money. */
export async function lockUser(tx: Transaction, userId: string): Promise<void> {
  await tx.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [userId]);
}

export async function cancelReservation(tx: Transaction, generationId: string): Promise<void> {
  await tx.query("insert into cancelled_reservations (generation_id) values ($1) on conflict do nothing", [
    generationId,
  ]);
}

export async function reservationCancelled(tx: Transaction, generationId: string): Promise<boolean> {
  const rows = await tx.query("select 1 from cancelled_reservations where generation_id = $1", [generationId]);
  return rows.length > 0;
}

export async function getBalance(userId: string, db: Transaction = pool): Promise<Balance> {
  const rows = await db.query<BalanceRow>(
    `select
       coalesce(sum(case
         when type in ('top_up', 'refund', 'release') then amount_micros
         when type in ('reserve', 'top_up_reversal') then -amount_micros
         else 0
       end), 0) as available_micros,
       coalesce(sum(case
         when type = 'reserve' then amount_micros
         when type in ('capture', 'release') then -amount_micros
         else 0
       end), 0) as reserved_micros
     from transactions
     where user_id = $1 and deployment = $2`,
    [userId, config.deployment()],
  );

  return mapBalanceRow(rows[0]);
}

export async function topUpStatus(userId: string, transactionId: string) {
  const [row] = await query<{ status: "refunded" | "credited" | "pending" }>(
    `select case when status = 'refunded' then 'refunded'
                 when status = 'completed' and credited_at is not null then 'credited'
                 else 'pending' end as status
       from payments where user_id = $1 and provider_transaction_id = $2
        and coalesce(paddle_environment, 'production') = $3`,
    [userId, transactionId, config.paddleEnvironment()],
  );
  return row?.status;
}

export async function findByKey(idempotencyKey: string, db: Transaction = pool): Promise<LedgerEntry | null> {
  const rows = await db.query<TransactionRow>(
    `select ${columns} from transactions where idempotency_key = $1 and deployment = $2`,
    [idempotencyKey, config.deployment()],
  );

  return rows[0] ? mapTransactionRow(rows[0]) : null;
}

/** Add one ledger row; null when its idempotency key was already written. */
export async function insertEntry(entry: NewEntry, db: Transaction = pool): Promise<LedgerEntry | null> {
  const rows = await db.query<TransactionRow>(
    `insert into transactions (user_id, generation_id, type, amount_micros, idempotency_key, deployment)
     values ($1, $2, $3, $4, $5, $6)
     on conflict (idempotency_key) do nothing
     returning ${columns}`,
    [entry.userId, entry.generationId, entry.type, entry.amountMicros, entry.idempotencyKey, config.deployment()],
  );

  return rows[0] ? mapTransactionRow(rows[0]) : null;
}

const paymentColumns = `
  id,
  user_id,
  provider,
  provider_transaction_id,
  provider_customer_id,
  status,
  amount_micros,
  amount_cents,
  currency,
  checkout_url,
  created_at,
  updated_at
`;

function paymentValues(payment: NewPayment): unknown[] {
  return [
    payment.userId,
    payment.provider,
    payment.providerTransactionId,
    payment.providerCustomerId,
    payment.status,
    payment.amountMicros,
    payment.amountCents,
    payment.currency,
    payment.checkoutUrl,
    payment.raw === null ? null : JSON.stringify(payment.raw),
  ];
}

/** Record a started checkout; a webhook that arrived first wins, so never downgrade it. */
export async function insertPayment(payment: NewPayment, db: Transaction = pool): Promise<Payment | null> {
  const rows = await db.query<PaymentRow>(
    `insert into payments (
       user_id, provider, provider_transaction_id, provider_customer_id, status,
       amount_micros, amount_cents, currency, checkout_url, raw, paddle_environment, check_after
     )
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, now() + interval '5 minutes')
     on conflict (provider_transaction_id) do nothing
     returning ${paymentColumns}`,
    [...paymentValues(payment), config.paddleEnvironment()],
  );

  return rows[0] ? mapPaymentRow(rows[0]) : null;
}

/** Serialize delivery and confirmation even when there is no payment row to lock yet. */
export async function lockPayment(transactionId: string, db: Transaction): Promise<void> {
  await db.query("select pg_advisory_xact_lock(hashtextextended($1, 1))", [transactionId]);
}

export async function hasPayment(transactionId: string): Promise<boolean> {
  const rows = await query("select id from payments where provider_transaction_id = $1", [transactionId]);
  return rows.length > 0;
}

/** Confirmation cannot change the owner, face value or currency of a checkout. */
export async function upsertPayment(payment: NewPayment, db: Transaction): Promise<void> {
  const rows = await db.query(
    `insert into payments (
       user_id, provider, provider_transaction_id, provider_customer_id, status,
       amount_micros, amount_cents, currency, checkout_url, raw, paddle_environment
     )
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11)
     on conflict (provider_transaction_id) do update set
       provider_customer_id = coalesce(excluded.provider_customer_id, payments.provider_customer_id),
       status = case when payments.status = 'refunded' then 'refunded' else 'completed' end,
       raw = excluded.raw,
       updated_at = now()
     where payments.user_id = excluded.user_id and payments.provider = excluded.provider
       and payments.amount_cents = excluded.amount_cents and payments.amount_micros = excluded.amount_micros
       and payments.currency = excluded.currency
       and coalesce(payments.paddle_environment, 'production') = excluded.paddle_environment
     returning id`,
    [...paymentValues(payment), config.paddleEnvironment()],
  );

  if (!rows.length) throw new Error("Paddle confirmation does not match the original checkout");
}

/** Only the reversed flag can change, and a stale approval cannot clear it. */
export async function recordAdjustment(adjustment: PaymentReversal, db: Transaction): Promise<void> {
  const rows = await db.query(
    `insert into paddle_adjustments (adjustment_id, provider_transaction_id, action, reversed, items)
     values ($1, $2, $3, $4, $5::jsonb)
     on conflict (adjustment_id) do update set reversed = paddle_adjustments.reversed or excluded.reversed
     where paddle_adjustments.provider_transaction_id = excluded.provider_transaction_id
       and paddle_adjustments.action = excluded.action and paddle_adjustments.items = excluded.items
     returning adjustment_id`,
    [
      adjustment.adjustmentId,
      adjustment.transactionId,
      adjustment.action,
      adjustment.reversed,
      JSON.stringify(adjustment.items),
    ],
  );

  if (!rows.length) throw new Error("Conflicting Paddle adjustment");
}

export async function listAdjustments(transactionId: string, db: Transaction): Promise<PaymentReversal[]> {
  return db.query<PaymentReversal>(
    `select adjustment_id as "adjustmentId", provider_transaction_id as "transactionId", action, reversed, items
     from paddle_adjustments where provider_transaction_id = $1`,
    [transactionId],
  );
}

export async function lockConfirmedPayment(transactionId: string, db: Transaction): Promise<PaymentState | null> {
  const rows = await db.query<PaymentState>(
    `select user_id as "userId", amount_cents::int as "amountCents", reversed_cents::int as "reversedCents",
            adjustment_revision as revision, credited_at is not null as credited, raw
     from payments where provider_transaction_id = $1 and status in ('completed', 'refunded')
       and coalesce(paddle_environment, 'production') = $2
     for update`,
    [transactionId, config.paddleEnvironment()],
  );

  return rows[0] ?? null;
}

/** Claim the ledger transition while holding the payment row lock. */
export async function claimPayment(
  transactionId: string,
  revision: number,
  reversedCents: number,
  db: Transaction,
): Promise<void> {
  const rows = await db.query(
    `update payments
     set reversed_cents = $3, adjustment_revision = adjustment_revision + 1,
         status = case when $3 = amount_cents then 'refunded' else 'completed' end,
         credited_at = case when $3 < amount_cents then coalesce(credited_at, now()) else credited_at end,
         updated_at = now()
     where provider_transaction_id = $1 and adjustment_revision = $2
     returning id`,
    [transactionId, revision, reversedCents],
  );

  if (!rows.length) throw new Error("Paddle payment state changed while reconciling");
}

/** The Paddle customer already linked to a user, if a checkout was created before. */
export async function findCustomerId(userId: string, db: Transaction = pool): Promise<string | null> {
  const rows = await db.query<{ provider_customer_id: string }>(
    `select provider_customer_id
     from payments
     where user_id = $1 and provider = 'paddle' and provider_customer_id is not null
       and coalesce(paddle_environment, 'production') = $2
     order by created_at desc
     limit 1`,
    [userId, config.paddleEnvironment()],
  );

  return rows[0]?.provider_customer_id ?? null;
}

/** Record a delivered Paddle event; false when its event id was already processed. */
export async function recordWebhookEvent(
  eventId: string,
  eventType: string,
  occurredAt: string,
  db: Transaction = pool,
): Promise<boolean> {
  const rows = await db.query<{ event_id: string }>(
    `insert into processed_webhooks (event_id, event_type, occurred_at, reconciled)
     values ($1, $2, $3, true)
     on conflict (event_id) do update set reconciled = true where not processed_webhooks.reconciled
     returning event_id`,
    [eventId, eventType, occurredAt],
  );

  return rows.length > 0;
}

/** A user's ledger entries, newest first, starting after the entry a previous page ended on. */
export async function listForUser(userId: string, limit: number, afterId: string | null): Promise<LedgerEntry[]> {
  const rows = await query<TransactionRow & { boundary: string }>(
    `select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as boundary, ${columns}
     from transactions
     where user_id = $1 and deployment = $4
       and (
         $3::text is null
         or (created_at, id) < (split_part($3,'~',2)::timestamptz, split_part($3,'~',1)::uuid)
       )
     order by created_at desc, id desc
     limit $2`,
    [userId, limit, afterId, config.deployment()],
  );

  return rows.map((row) => pageRow(mapTransactionRow(row), row.boundary));
}

/** Net generation spend across the ledger, from captures minus refunds. */
export async function getUsageSummary(userId: string, db: Transaction = pool): Promise<UsageSummary> {
  const rows = await db.query<UsageSummaryRow>(
    `select
       coalesce(sum(case
         when created_at >= date_trunc('day', now() at time zone 'UTC') at time zone 'UTC'
           then case when type = 'capture' then amount_micros when type = 'refund' then -amount_micros else 0 end
         else 0
       end), 0) as today_micros,
       coalesce(sum(case
         when created_at >= date_trunc('month', now() at time zone 'UTC') at time zone 'UTC'
           then case when type = 'capture' then amount_micros when type = 'refund' then -amount_micros else 0 end
         else 0
       end), 0) as month_micros,
       coalesce(sum(case when type = 'capture' then amount_micros when type = 'refund' then -amount_micros else 0 end), 0) as all_time_micros
     from transactions
     where user_id = $1 and deployment = $2`,
    [userId, config.deployment()],
  );
  const row = rows[0];

  return {
    todayMicros: Math.max(0, toSafeInteger(row?.today_micros ?? 0)),
    monthMicros: Math.max(0, toSafeInteger(row?.month_micros ?? 0)),
    allTimeMicros: Math.max(0, toSafeInteger(row?.all_time_micros ?? 0)),
  };
}

/** Lease a small batch without keeping database locks during Paddle requests. */
export async function claimPendingCheckouts() {
  return query<{ transactionId: string; userId: string; amountCents: number }>(
    `update payments set check_after = now() + interval '15 minutes'
     where id in (
       select id from payments
       where status = 'created' and paddle_environment = $1
         and check_after <= now() and created_at > now() - interval '7 days'
       order by check_after limit 10 for update skip locked
     )
     returning provider_transaction_id as "transactionId", user_id as "userId", amount_cents::int as "amountCents"`,
    [config.paddleEnvironment()],
  );
}

/** Audit by durable keys because deleting history clears the generation FK. */
export async function auditSettlements() {
  const [report] = await query<{ mismatches: number; overdue: number }>(
    `with operations as (
       select split_part(idempotency_key, ':', 2) as job,
              count(*) filter (where type = 'reserve') as holds,
              count(*) filter (where type <> 'reserve') as settlements,
              sum(case when type = 'reserve' then amount_micros else -amount_micros end) as net,
              count(distinct user_id) as owners,
              max(created_at) as last_change
         from transactions
        where deployment = $1 and type in ('reserve','capture','release')
        group by 1
     )
     select count(*) filter (
              where owners <> 1 or holds <> 1 or settlements > 1 or (settlements = 1 and net <> 0)
            )::int as mismatches,
            count(*) filter (
              where settlements = 0 and last_change < now() - interval '1 hour'
            )::int as overdue
       from operations`,
    [config.deployment()],
  );
  return report;
}
