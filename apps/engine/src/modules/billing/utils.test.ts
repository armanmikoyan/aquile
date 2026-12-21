import { describe, expect, it } from "vitest";
import {
  mapBalanceRow,
  mapPaymentRow,
  mapTransactionRow,
  microsFromCents,
  parseTopUpBody,
  processingFeeCents,
  reserveKey,
  reversedPrincipalCents,
  settleKey,
  topUpKey,
} from "./utils";

const GENERATION = "99999999-9999-4999-8999-999999999999";

describe("billing utils", () => {
  it("keys a generation's hold and its single settlement", () => {
    expect(reserveKey(GENERATION)).toBe(`reserve:${GENERATION}`);
    expect(settleKey(GENERATION)).toBe(`settle:${GENERATION}`);
  });

  it("keys a top-up by its payment reference", () => {
    expect(topUpKey("order-1")).toBe("top-up:order-1");
  });

  it("reads bigint sums and defaults an empty ledger to zero", () => {
    expect(mapBalanceRow({ available_micros: "4280000", reserved_micros: "510000" })).toEqual({
      availableMicros: 4_280_000,
      reservedMicros: 510_000,
      currency: "USD",
    });
    expect(mapBalanceRow(undefined)).toEqual({ availableMicros: 0, reservedMicros: 0, currency: "USD" });
  });

  it("reads whole-dollar top-ups from $5 to $10,000 as cents", () => {
    expect(parseTopUpBody({ amount: 5 })).toEqual({ ok: true, value: 500 });
    expect(parseTopUpBody({ amount: 10_000 })).toEqual({ ok: true, value: 1_000_000 });
    expect(parseTopUpBody({ amount: 50 })).toEqual({ ok: true, value: 5_000 });
  });

  it("rejects fractional, out-of-range and non-numeric top-ups", () => {
    for (const body of [{ amount: 4 }, { amount: 5.5 }, { amount: 10_001 }, { amount: "50" }, {}]) {
      expect(parseTopUpBody(body).ok).toBe(false);
    }
  });

  it("converts cents to micros", () => {
    expect(microsFromCents(500)).toBe(5_000_000);
  });

  it("grosses up the processing fee so Paddle's fee leaves the full top-up", () => {
    expect(processingFeeCents(500)).toBe(46);
    expect(processingFeeCents(5_000)).toBe(181);
    expect(processingFeeCents(10_000)).toBe(330);
    expect(processingFeeCents(1_000_000)).toBe(29_898);
  });

  describe("refunded balance principal", () => {
    const lines = { principalId: "balance", feeId: "fee", principalSubtotalCents: 500 };
    function refund(itemId: string, subtotalCents: number) {
      return {
        transactionId: "txn_1",
        adjustmentId: `adj_${itemId}_${subtotalCents}`,
        action: "refund" as const,
        reversed: false,
        items: [{ itemId, subtotalCents }],
      };
    }

    it("does not touch the balance for a fee-only or tax-only adjustment", () => {
      expect(reversedPrincipalCents(500, lines, [refund("fee", 46), refund("balance", 0)])).toBe(0);
    });

    it("does not guess which line an unknown adjustment applies to", () => {
      expect(() => reversedPrincipalCents(500, lines, [refund("other", 100)])).toThrow("unknown checkout line");
    });

    it("rounds once across legacy inclusive partials and unwinds the entire face credit at full refund", () => {
      const inclusive = { ...lines, principalSubtotalCents: 417 };
      const first = refund("balance", 2);
      const second = refund("balance", 1);
      expect(reversedPrincipalCents(500, inclusive, [first, second])).toBe(4);
      expect(reversedPrincipalCents(500, inclusive, [refund("balance", 3)])).toBe(4);
      expect(reversedPrincipalCents(500, inclusive, [first, second, refund("balance", 414)])).toBe(500);
    });

    it("preserves small deltas even when adjustment sums exceed safe integer precision", () => {
      const debit = { ...refund("balance", Number.MAX_SAFE_INTEGER), action: "chargeback" as const };
      const undo = { ...debit, adjustmentId: "undo", action: "chargeback_reverse" as const };
      const small = { ...refund("balance", 2), action: "chargeback" as const };
      expect(reversedPrincipalCents(500, lines, [debit, small, undo])).toBe(2);
    });
  });

  it("maps a payment row", () => {
    expect(
      mapPaymentRow({
        id: "p",
        user_id: "u",
        provider: "paddle",
        provider_transaction_id: "txn_1",
        provider_customer_id: null,
        status: "completed",
        amount_micros: "5000000",
        amount_cents: "500",
        currency: "USD",
        checkout_url: null,
        created_at: new Date("2026-12-14T09:00:00Z"),
        updated_at: new Date("2026-12-14T09:01:00Z"),
      }),
    ).toEqual({
      id: "p",
      userId: "u",
      provider: "paddle",
      providerTransactionId: "txn_1",
      providerCustomerId: null,
      status: "completed",
      amountMicros: 5_000_000,
      amountCents: 500,
      currency: "USD",
      checkoutUrl: null,
      createdAt: "2026-12-14T09:00:00.000Z",
      updatedAt: "2026-12-14T09:01:00.000Z",
    });
  });

  it("maps a ledger row", () => {
    expect(
      mapTransactionRow({
        id: "e",
        user_id: "u",
        generation_id: null,
        type: "top_up",
        amount_micros: "10000000",
        idempotency_key: "top_up:order-1",
        created_at: new Date("2026-11-26T09:00:00Z"),
      }),
    ).toEqual({
      id: "e",
      userId: "u",
      generationId: null,
      type: "top_up",
      amountMicros: 10_000_000,
      idempotencyKey: "top_up:order-1",
      createdAt: "2026-11-26T09:00:00.000Z",
    });
  });
});
