import {
  AdjustmentCreatedEvent,
  EventName,
  type EventEntity,
  TransactionCompletedEvent,
} from "@paddle/paddle-node-sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { approvedReversal, completedPayment, storedPaymentLines, unrelatedCompletion } from "./paddle";

const USER = "11111111-1111-4111-8111-111111111111";

function transaction(taxMode = "external", inclusive = false) {
  const subtotal = inclusive ? "455" : "546";
  const total = inclusive ? "546" : "655";
  const items = ["500", "46"].map((amount, index) => ({
    quantity: 1,
    price: {
      id: `pri_${index}`,
      product_id: "pro_1",
      tax_mode: taxMode,
      quantity: { minimum: 1, maximum: 1 },
      unit_price: { currency_code: "USD", amount },
    },
  }));
  const line = (id: string, index: number, net: string, tax: string, gross: string) => ({
    id,
    price_id: `pri_${index}`,
    quantity: 1,
    totals: { subtotal: net, tax, total: gross, discount: "0" },
  });
  return {
    id: "txn_1",
    status: "completed",
    custom_data: { userId: USER, amountCents: 500, processingFeeCents: 46 },
    currency_code: "USD",
    customer_id: "ctm_1",
    items,
    payments: [{ status: "captured", amount: total }],
    details: {
      tax_rates_used: [],
      line_items: inclusive
        ? [line("fee", 1, "38", "8", "46"), line("balance", 0, "417", "83", "500")]
        : [line("fee", 1, "46", "9", "55"), line("balance", 0, "500", "100", "600")],
      totals: {
        subtotal,
        total,
        grand_total: total,
        tax: inclusive ? "91" : "109",
        discount: "0",
        currency_code: "USD",
        credit: "0",
        credit_to_balance: "0",
        balance: "0",
      },
    },
  };
}

function fromSdk(data: ReturnType<typeof transaction>) {
  return new TransactionCompletedEvent({ data } as unknown as ConstructorParameters<
    typeof TransactionCompletedEvent
  >[0]);
}

function event(eventType = EventName.TransactionCompleted, data: Record<string, unknown> = {}) {
  return {
    eventType,
    data: {
      ...fromSdk(transaction()).data,
      ...data,
    },
  } as unknown as EventEntity;
}

describe("Paddle completed payments", () => {
  beforeEach(() => {
    vi.stubEnv("PADDLE_PRODUCT_ID", "pro_1");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("normalizes a completed balance top-up", () => {
    const completed = event();

    expect(completedPayment(completed)).toEqual({
      transactionId: "txn_1",
      userId: USER,
      customerId: "ctm_1",
      amountCents: 500,
      lines: { principalId: "balance", feeId: "fee", principalSubtotalCents: 500 },
      adjustments: [],
      raw: completed,
    });
  });

  it("ignores other event types", () => {
    expect(completedPayment(event(EventName.TransactionCreated))).toBeNull();
  });

  it("distinguishes genuinely unrelated sales from top-ups with a product mismatch", () => {
    const sale = transaction();
    for (const item of sale.items) item.price.product_id = "another";
    expect(unrelatedCompletion(fromSdk(sale))).toBe(false);
    expect(unrelatedCompletion({ ...fromSdk(sale), data: { ...fromSdk(sale).data, customData: null } })).toBe(true);
  });

  it("ignores transactions that are not completed", () => {
    expect(completedPayment(event(EventName.TransactionCompleted, { status: "ready" }))).toBeNull();
  });

  it("ignores another product, currency or amount range", () => {
    expect(
      completedPayment(event(EventName.TransactionCompleted, { items: [{ price: { productId: "other" } }] })),
    ).toBeNull();
    expect(completedPayment(event(EventName.TransactionCompleted, { currencyCode: "EUR" }))).toBeNull();
    expect(
      completedPayment(event(EventName.TransactionCompleted, { customData: { userId: USER, amountCents: 100 } })),
    ).toBeNull();
  });

  it("ignores a missing user, a short or malformed total, or malformed custom data", () => {
    expect(completedPayment(event(EventName.TransactionCompleted, { customData: { amountCents: 500 } }))).toBeNull();
    expect(
      completedPayment(
        event(EventName.TransactionCompleted, { details: { totals: { total: "400", grandTotal: "400" } } }),
      ),
    ).toBeNull();
    expect(completedPayment(event(EventName.TransactionCompleted, { details: undefined }))).toBeNull();
    expect(
      completedPayment(
        event(EventName.TransactionCompleted, { details: { totals: { total: "500oops", grandTotal: "500oops" } } }),
      ),
    ).toBeNull();
    expect(
      completedPayment(event(EventName.TransactionCompleted, { customData: { userId: "nope", amountCents: 500 } })),
    ).toBeNull();
  });

  it.each(["account_setting", "internal", "location"])(
    "accepts legitimate inclusive %s checkouts and retains the net basis",
    (mode) => {
      const completed = fromSdk(transaction(mode, true));
      const lines = { principalId: "balance", feeId: "fee", principalSubtotalCents: 417 };
      expect(completedPayment(completed)).toMatchObject({ amountCents: 500, lines });
      expect(storedPaymentLines(completed, 500)).toEqual(lines);
      expect(storedPaymentLines(completed.data, 500)).toEqual(lines);
    },
  );

  it("requires the entire pre-tax amount on an external checkout", () => {
    expect(completedPayment(fromSdk(transaction("external", true)))).toBeNull();
  });

  it.each(["", "546.0", "5.46e2", "9007199254740993", "-546", "545"])(
    "rejects a short or malformed capture %j",
    (amount) => {
      const data = transaction("account_setting", true);
      data.payments[0].amount = amount;
      expect(completedPayment(fromSdk(data))).toBeNull();
    },
  );

  it.each(["discount", "credit", "credit_to_balance", "balance"] as const)("rejects nonzero %s", (field) => {
    const data = transaction();
    data.details.totals[field] = "1";
    expect(completedPayment(fromSdk(data))).toBeNull();
  });

  it("rejects another product even with a matching product elsewhere, and mismatched line ids", () => {
    const data = transaction();
    data.items[1].price.product_id = "other";
    expect(completedPayment(fromSdk(data))).toBeNull();
    data.items[1].price.product_id = "pro_1";
    data.details.line_items[0].price_id = "pri_0";
    expect(completedPayment(fromSdk(data))).toBeNull();
  });

  it("does not allow a higher fee to cover a short balance line", () => {
    const data = transaction();
    data.details.line_items[0].totals = { subtotal: "47", tax: "9", total: "56", discount: "0" };
    data.details.line_items[1].totals = { subtotal: "499", tax: "100", total: "599", discount: "0" };
    expect(completedPayment(fromSdk(data))).toBeNull();
  });
});

describe("Paddle approved reversals", () => {
  function adjustment(eventType = EventName.AdjustmentUpdated, data: Record<string, unknown> = {}) {
    return {
      eventType,
      data: {
        id: "adj_1",
        status: "approved",
        action: "refund",
        transactionId: "txn_1",
        currencyCode: "USD",
        items: [{ itemId: "balance", type: "partial", totals: { subtotal: "150", tax: "30", total: "180" } }],
        ...data,
      },
    } as unknown as EventEntity;
  }

  it("normalizes an approved refund or chargeback", () => {
    const refund = adjustment();
    const chargeback = adjustment(EventName.AdjustmentCreated, { action: "chargeback" });

    expect(approvedReversal(refund)).toEqual({
      adjustmentId: "adj_1",
      transactionId: "txn_1",
      action: "refund",
      reversed: false,
      items: [{ itemId: "balance", subtotalCents: 150 }],
    });
    expect(approvedReversal(chargeback)).toMatchObject({ adjustmentId: "adj_1", transactionId: "txn_1" });
  });

  it("uses SDK item_id and pre-tax totals, not the adjustment item ID or gross amount", () => {
    const reversal = new AdjustmentCreatedEvent({
      data: {
        id: "adj_2",
        transaction_id: "txn_1",
        currency_code: "USD",
        status: "approved",
        action: "chargeback_reverse",
        totals: { total: "180" },
        items: [
          {
            id: "adj_item",
            item_id: "balance",
            type: "partial",
            amount: "180",
            totals: { subtotal: "150", tax: "30", total: "180" },
          },
        ],
      },
    } as unknown as ConstructorParameters<typeof AdjustmentCreatedEvent>[0]);
    expect(approvedReversal(reversal)).toMatchObject({
      action: "chargeback_reverse",
      items: [{ itemId: "balance", subtotalCents: 150 }],
    });
  });

  it("ignores pending or rejected adjustments, other actions and event types", () => {
    expect(approvedReversal(adjustment(EventName.AdjustmentUpdated, { status: "pending_approval" }))).toBeNull();
    expect(approvedReversal(adjustment(EventName.AdjustmentUpdated, { status: "rejected" }))).toBeNull();
    expect(approvedReversal(adjustment(EventName.AdjustmentUpdated, { action: "chargeback_warning" }))).toBeNull();
    expect(approvedReversal(adjustment(EventName.TransactionCompleted))).toBeNull();
  });

  it.each([
    { id: undefined },
    { transactionId: undefined },
    { currencyCode: "EUR" },
    { items: [] },
    { items: [{ itemId: "balance", totals: { subtotal: "1e2", tax: "0", total: "100" } }] },
  ])("rejects malformed approved adjustments for retry: %j", (overrides) => {
    expect(() => approvedReversal(adjustment(EventName.AdjustmentUpdated, overrides))).toThrow();
  });
});
