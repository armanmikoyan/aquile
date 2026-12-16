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
  PaymentRow,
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

export async function getBalance(userId: string, db: Transaction = pool): Promise<Balance> {
  const rows = await db.query<BalanceRow>(
    `select
       coalesce(sum(case
         when type in ('top_up', 'refund', 'release') then amount_micros
         when type = 'reserve' then -amount_micros
         else 0
       end), 0) as available_micros,
       coalesce(sum(case
         when type = 'reserve' then amount_micros
         when type in ('capture', 'release') then -amount_micros
         else 0
       end), 0) as reserved_micros
     from transactions
     where user_id = $1`,
    [userId],
  );

  return mapBalanceRow(rows[0]);
}

export async function findByKey(idempotencyKey: string, db: Transaction = pool): Promise<LedgerEntry | null> {
  const rows = await db.query<TransactionRow>(`select ${columns} from transactions where idempotency_key = $1`, [
    idempotencyKey,
  ]);

  return rows[0] ? mapTransactionRow(rows[0]) : null;
}

/** Add one ledger row; null when its idempotency key was already written. */
export async function insertEntry(entry: NewEntry, db: Transaction = pool): Promise<LedgerEntry | null> {
  const rows = await db.query<TransactionRow>(
    `insert into transactions (user_id, generation_id, type, amount_micros, idempotency_key)
     values ($1, $2, $3, $4, $5)
     on conflict (idempotency_key) do nothing
     returning ${columns}`,
    [entry.userId, entry.generationId, entry.type, entry.amountMicros, entry.idempotencyKey],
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
       amount_micros, amount_cents, currency, checkout_url, raw
     )
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
     on conflict (provider_transaction_id) do nothing
     returning ${paymentColumns}`,
    paymentValues(payment),
  );

  return rows[0] ? mapPaymentRow(rows[0]) : null;
}

/** Store confirmed provider details on an existing checkout; the credit claim sets the status. */
export async function upsertPayment(payment: NewPayment, db: Transaction = pool): Promise<Payment> {
  const rows = await db.query<PaymentRow>(
    `insert into payments (
       user_id, provider, provider_transaction_id, provider_customer_id, status,
       amount_micros, amount_cents, currency, checkout_url, raw
     )
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
     on conflict (provider_transaction_id) do update set
       provider_customer_id = coalesce(excluded.provider_customer_id, payments.provider_customer_id),
       amount_micros = excluded.amount_micros,
       amount_cents = excluded.amount_cents,
       currency = excluded.currency,
       checkout_url = coalesce(excluded.checkout_url, payments.checkout_url),
       raw = coalesce(excluded.raw, payments.raw),
       updated_at = now()
     returning ${paymentColumns}`,
    paymentValues(payment),
  );

  return mapPaymentRow(rows[0]);
}

/** Claim the one credit for a completed payment; null when it was already credited. */
export async function markPaymentCredited(
  providerTransactionId: string,
  db: Transaction = pool,
): Promise<{ userId: string; amountMicros: number } | null> {
  const rows = await db.query<{ user_id: string; amount_micros: string | number }>(
    `update payments
     set status = 'completed', credited_at = now(), updated_at = now()
     where provider_transaction_id = $1 and credited_at is null
     returning user_id, amount_micros`,
    [providerTransactionId],
  );

  const row = rows[0];

  return row ? { userId: row.user_id, amountMicros: toSafeInteger(row.amount_micros) } : null;
}

/** A user's ledger entries, newest first, starting after the entry a previous page ended on. */
export async function listForUser(userId: string, limit: number, afterId: string | null): Promise<LedgerEntry[]> {
  const rows = await query<TransactionRow>(
    `select ${columns}
     from transactions
     where user_id = $1
       and (
         $3::uuid is null
         or (created_at, id) < (
           select previous.created_at, previous.id
           from transactions as previous
           where previous.id = $3 and previous.user_id = $1
         )
       )
     order by created_at desc, id desc
     limit $2`,
    [userId, limit, afterId],
  );

  return rows.map(mapTransactionRow);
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
     where user_id = $1`,
    [userId],
  );
  const row = rows[0];

  return {
    todayMicros: Math.max(0, toSafeInteger(row?.today_micros ?? 0)),
    monthMicros: Math.max(0, toSafeInteger(row?.month_micros ?? 0)),
    allTimeMicros: Math.max(0, toSafeInteger(row?.all_time_micros ?? 0)),
  };
}
