import { EventName, type EventEntity } from "@paddle/paddle-node-sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { completedPayment } from "./paddle";

const USER = "11111111-1111-4111-8111-111111111111";

function event(eventType = EventName.TransactionCompleted, data: Record<string, unknown> = {}) {
  return {
    eventType,
    data: {
      id: "txn_1",
      status: "completed",
      customData: { userId: USER, amountCents: 500 },
      currencyCode: "USD",
      customerId: "ctm_1",
      items: [{ price: { productId: "pro_1" } }],
      details: { totals: { subtotal: "500" } },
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

  it("ignores a missing user, a missing or mismatched subtotal, or malformed custom data", () => {
    expect(completedPayment(event(EventName.TransactionCompleted, { customData: { amountCents: 500 } }))).toBeNull();
    expect(
      completedPayment(event(EventName.TransactionCompleted, { details: { totals: { subtotal: "400" } } })),
    ).toBeNull();
    expect(completedPayment(event(EventName.TransactionCompleted, { details: undefined }))).toBeNull();
    expect(
      completedPayment(event(EventName.TransactionCompleted, { details: { totals: { subtotal: "500oops" } } })),
    ).toBeNull();
    expect(
      completedPayment(event(EventName.TransactionCompleted, { customData: { userId: "nope", amountCents: 500 } })),
    ).toBeNull();
  });

  it("does not credit a discounted or credit-funded checkout at full value", () => {
    expect(
      completedPayment(
        event(EventName.TransactionCompleted, {
          details: { totals: { subtotal: "500", discount: "100", credit: "0" } },
        }),
      ),
    ).toBeNull();
    expect(
      completedPayment(
        event(EventName.TransactionCompleted, {
          details: { totals: { subtotal: "500", discount: "0", credit: "500" } },
        }),
      ),
    ).toBeNull();
  });
});
