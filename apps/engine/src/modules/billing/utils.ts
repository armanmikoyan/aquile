import type { ParseResult } from "@/shared/types";
import { isRecord, parseFailure, toIsoString, toSafeInteger } from "@/shared/utils";
import { BILLING_ERRORS, CURRENCY, PROCESSING_FEE, TOP_UP } from "./constants";
import type {
  Balance,
  BalanceRow,
  LedgerEntry,
  Payment,
  PaymentLines,
  PaymentReversal,
  PaymentRow,
  TransactionRow,
  TransactionView,
} from "./types";

/** The ledger key that holds a generation's price once. */
export function reserveKey(generationId: string): string {
  return `reserve:${generationId}`;
}

/** The ledger key that credits one payment once, from the payment's own reference. */
export function topUpKey(reference: string): string {
  return `top-up:${reference}`;
}

/** The one ledger key capture and release share, so a generation settles once and one way. */
export function settleKey(generationId: string): string {
  return `settle:${generationId}`;
}

/** The checked top-up amount in cents from `{ amount }`, where amount is whole USD dollars. */
export function parseTopUpBody(body: unknown): ParseResult<number> {
  const amount = isRecord(body) ? body.amount : undefined;

  return typeof amount === "number" &&
    Number.isInteger(amount) &&
    amount >= TOP_UP.minDollars &&
    amount <= TOP_UP.maxDollars
    ? { ok: true, value: amount * 100 }
    : parseFailure(BILLING_ERRORS.invalidTopUp);
}

/** USD cents to the ledger's USD micros. */
export function microsFromCents(cents: number): number {
  return cents * 10_000;
}

export function processingFeeCents(amountCents: number): number {
  const { rateBps, fixedCents } = PROCESSING_FEE;
  const numerator = amountCents * rateBps + fixedCents * 10_000;
  const denominator = 10_000 - rateBps;

  return Math.ceil(numerator / denominator);
}

/** Project the entire adjustment set, not the delivery order. Reverse only the
 * balance line, never the processing fee or tax. Paddle can report the same
 * chargeback undo as both a reversed status and a chargeback_reverse action. */
export function reversedPrincipalCents(
  amountCents: number,
  lines: PaymentLines,
  adjustments: PaymentReversal[],
): number {
  let refunds = 0n;
  let chargebacks = 0n;
  let reversed = 0n;
  let restored = 0n;

  for (const adjustment of adjustments) {
    for (const { itemId, subtotalCents } of adjustment.items) {
      if (itemId === lines.feeId) continue;
      if (itemId !== lines.principalId) throw new Error("Paddle adjustment references an unknown checkout line");

      const amount = BigInt(subtotalCents);
      if (adjustment.action === "refund") refunds += amount;
      else if (adjustment.action === "chargeback_reverse") restored += amount;
      else {
        chargebacks += amount;
        if (adjustment.reversed) reversed += amount;
      }
    }
  }

  const outstanding = chargebacks - (reversed > restored ? reversed : restored);
  const net = refunds + (outstanding > 0n ? outstanding : 0n);
  const basis = BigInt(lines.principalSubtotalCents);

  // Legacy inclusive checkouts credited the face value. Apply the refunded
  // share of the pre-tax line once, so splitting a refund cannot affect rounding.
  if (net >= basis) return amountCents;
  return Number((net * BigInt(amountCents) + basis / 2n) / basis);
}

export function mapPaymentRow(row: PaymentRow): Payment {
  return {
    id: row.id,
    userId: row.user_id,
    provider: row.provider,
    providerTransactionId: row.provider_transaction_id,
    providerCustomerId: row.provider_customer_id,
    status: row.status,
    amountMicros: toSafeInteger(row.amount_micros),
    amountCents: toSafeInteger(row.amount_cents),
    currency: row.currency,
    checkoutUrl: row.checkout_url,
    createdAt: toIsoString(row.created_at),
    updatedAt: toIsoString(row.updated_at),
  };
}

export function mapBalanceRow(row: BalanceRow | undefined): Balance {
  return {
    availableMicros: row ? toSafeInteger(row.available_micros) : 0,
    reservedMicros: row ? toSafeInteger(row.reserved_micros) : 0,
    currency: CURRENCY,
  };
}

export function mapTransactionRow(row: TransactionRow): LedgerEntry {
  return {
    id: row.id,
    userId: row.user_id,
    generationId: row.generation_id,
    type: row.type,
    amountMicros: toSafeInteger(row.amount_micros),
    idempotencyKey: row.idempotency_key,
    createdAt: toIsoString(row.created_at),
  };
}

export function toTransactionView(entry: LedgerEntry): TransactionView {
  return {
    id: entry.id,
    generationId: entry.generationId,
    type: entry.type,
    amountMicros: entry.amountMicros,
    createdAt: entry.createdAt,
  };
}
