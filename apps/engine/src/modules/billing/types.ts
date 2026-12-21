import type { CURRENCY, PAYMENT_PROVIDERS, PAYMENT_STATUSES, TRANSACTION_TYPES } from "./constants";

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** How a reservation ends: spent on success, or returned on failure. */
export type Settlement = Extract<TransactionType, "capture" | "release">;

/** A user's money, derived from the ledger: spendable now, and held for running generations. */
export type { Balance } from "@aquile/contracts/billing";

export interface BalanceRow {
  available_micros: string | number;
  reserved_micros: string | number;
}

export interface LedgerEntry {
  id: string;
  userId: string;
  generationId: string | null;
  type: TransactionType;
  amountMicros: number;
  idempotencyKey: string;
  createdAt: string;
}

export interface TransactionRow {
  id: string;
  user_id: string;
  generation_id: string | null;
  type: TransactionType;
  amount_micros: string | number;
  idempotency_key: string;
  created_at: Date | string;
}

export type NewEntry = Omit<LedgerEntry, "id" | "createdAt">;

export type TransactionView = Omit<LedgerEntry, "userId" | "idempotencyKey">;

export interface UsageSummary {
  todayMicros: number;
  monthMicros: number;
  allTimeMicros: number;
}

export interface UsageSummaryRow {
  today_micros: string | number;
  month_micros: string | number;
  all_time_micros: string | number;
}

export interface TransactionPage {
  transactions: TransactionView[];
  nextCursor: string | null;
  summary: UsageSummary;
}

export interface ReserveRequest {
  userId: string;
  generationId: string;
  amountMicros: number;
}

/** A confirmed payment to credit; `reference` is the payment's own id, so it credits once. */
export interface TopUpCredit {
  userId: string;
  amountMicros: number;
  reference: string;
}

/** A checkout created with the provider, before the payer has paid. */
export interface Checkout {
  transactionId: string;
  checkoutUrl: string;
  feeCents: number;
}

/** The one thing the lab needs to open the provider checkout for a top-up. */
export interface TopUpCheckout {
  transactionId: string;
  checkoutUrl: string;
  feeCents: number;
}

/** Paddle adjustments refer to transaction line IDs, not price or product IDs. */
export interface PaymentReversal {
  adjustmentId: string;
  transactionId: string;
  action: "refund" | "chargeback" | "chargeback_reverse";
  reversed: boolean;
  items: { itemId: string; subtotalCents: number }[];
}

export interface PaymentLines {
  principalId: string;
  feeId: string;
  principalSubtotalCents: number;
}

/** Locked state of a previously confirmed payment. Revision zero predates partial reversals. */
export interface PaymentState {
  userId: string;
  amountCents: number;
  reversedCents: number;
  revision: number;
  credited: boolean;
  raw: unknown;
}

export interface Payment {
  id: string;
  userId: string;
  provider: PaymentProvider;
  providerTransactionId: string;
  providerCustomerId: string | null;
  status: PaymentStatus;
  amountMicros: number;
  amountCents: number;
  currency: typeof CURRENCY;
  checkoutUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRow {
  id: string;
  user_id: string;
  provider: PaymentProvider;
  provider_transaction_id: string;
  provider_customer_id: string | null;
  status: PaymentStatus;
  amount_micros: string | number;
  amount_cents: string | number;
  currency: typeof CURRENCY;
  checkout_url: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export type NewPayment = Omit<Payment, "id" | "createdAt" | "updatedAt"> & { raw: unknown };

/** The signed provider event, normalized to the fields the ledger needs. */
export interface CompletedPayment {
  transactionId: string;
  userId: string;
  customerId: string | null;
  amountCents: number;
  lines: PaymentLines;
  adjustments: PaymentReversal[];
  raw: unknown;
}
