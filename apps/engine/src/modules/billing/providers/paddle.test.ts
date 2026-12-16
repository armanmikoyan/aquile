import { EventName, type EventEntity } from "@paddle/paddle-node-sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { approvedReversal, completedPayment } from "./paddle";

const USER = "11111111-1111-4111-8111-111111111111";

function event(eventType = EventName.TransactionCompleted, data: Record<string, unknown> = {}) {
  return {
    eventType,
    data: {
      id: "txn_1",
      status: "completed",
      customData: { userId: USER, amountCents: 500, processingFeeCents: 46 },
      currencyCode: "USD",
      customerId: "ctm_1",
      items: [{ price: { productId: "pro_1" } }],
      details: { totals: { subtotal: "546", total: "546", grandTotal: "546" } },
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
      raw: completed,
    });
  });

  it("ignores other event types", () => {
    expect(completedPayment(event(EventName.TransactionCreated))).toBeNull();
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

  it("accepts tax added on top of the top-up and processing fee", () => {
    const completed = event(EventName.TransactionCompleted, {
      details: { totals: { subtotal: "546", tax: "109", total: "655", grandTotal: "655" } },
    });

    expect(completedPayment(completed)).not.toBeNull();
  });

  it("does not credit a checkout that leaves the processing fee unpaid", () => {
    expect(
      completedPayment(
        event(EventName.TransactionCompleted, {
          details: { totals: { subtotal: "500", total: "500", grandTotal: "500" } },
        }),
      ),
    ).toBeNull();
  });

  it("does not credit a discounted or credit-funded checkout at full value", () => {
    expect(
      completedPayment(
        event(EventName.TransactionCompleted, {
          details: { totals: { subtotal: "546", total: "446", grandTotal: "446", discount: "100", credit: "0" } },
        }),
      ),
    ).toBeNull();
    expect(
      completedPayment(
        event(EventName.TransactionCompleted, {
          details: { totals: { subtotal: "546", total: "546", grandTotal: "546", discount: "0", credit: "500" } },
        }),
      ),
    ).toBeNull();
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
        ...data,
      },
    } as unknown as EventEntity;
  }

  it("normalizes an approved refund or chargeback", () => {
    const refund = adjustment();
    const chargeback = adjustment(EventName.AdjustmentCreated, { action: "chargeback" });

    expect(approvedReversal(refund)).toEqual({ adjustmentId: "adj_1", transactionId: "txn_1", raw: refund });
    expect(approvedReversal(chargeback)).toMatchObject({ adjustmentId: "adj_1", transactionId: "txn_1" });
  });

  it("ignores pending or rejected adjustments, other actions and event types", () => {
    expect(approvedReversal(adjustment(EventName.AdjustmentUpdated, { status: "pending_approval" }))).toBeNull();
    expect(approvedReversal(adjustment(EventName.AdjustmentUpdated, { status: "rejected" }))).toBeNull();
    expect(approvedReversal(adjustment(EventName.AdjustmentUpdated, { action: "chargeback_warning" }))).toBeNull();
    expect(approvedReversal(adjustment(EventName.TransactionCompleted))).toBeNull();
    expect(approvedReversal(adjustment(EventName.AdjustmentUpdated, { id: undefined }))).toBeNull();
    expect(approvedReversal(adjustment(EventName.AdjustmentUpdated, { transactionId: undefined }))).toBeNull();
  });
});
