import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const create = vi.hoisted(() => vi.fn());
const get = vi.hoisted(() => vi.fn());
const createCustomer = vi.hoisted(() => vi.fn());

vi.mock("@paddle/paddle-node-sdk", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@paddle/paddle-node-sdk")>();

  return {
    ...actual,
    Paddle: class {
      transactions = { create, get };
      customers = { create: createCustomer };
    },
  };
});

import { completedCheckout, createCheckout, createCustomer as createPaddleCustomer } from "./paddle";

const USER = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  vi.stubEnv("PADDLE_API_KEY", "pdl_sdbx_test");
  vi.stubEnv("PADDLE_PRODUCT_ID", "pro_1");
  create.mockResolvedValue({
    id: "txn_1",
    checkout: { url: "https://example.com/pricing?_ptxn=txn_1" },
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  create.mockReset();
  get.mockReset();
  createCustomer.mockReset();
});

describe("Paddle checkout links", () => {
  it("uses the transaction checkout link by default", async () => {
    await expect(createCheckout({ userId: USER, amountCents: 500 })).resolves.toEqual({
      transactionId: "txn_1",
      checkoutUrl: "https://example.com/pricing?_ptxn=txn_1",
      feeCents: 46,
    });
  });

  it("passes the Paddle customer id when pre-filling checkout", async () => {
    await createCheckout({ userId: USER, amountCents: 500, customerId: "ctm_1" });

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ customerId: "ctm_1" }));
  });

  it("adds a tax-exclusive processing fee line and credits the full top-up", async () => {
    await createCheckout({ userId: USER, amountCents: 500 });

    expect(create).toHaveBeenCalledWith({
      items: [
        {
          quantity: 1,
          price: {
            productId: "pro_1",
            name: "Aquile balance",
            description: "Balance top-up of $5.00 USD",
            unitPrice: { amount: "500", currencyCode: "USD" },
            taxMode: "external",
          },
        },
        {
          quantity: 1,
          price: {
            productId: "pro_1",
            name: "Payment processing fee",
            description: "Payment processing fee for the $5.00 top-up",
            unitPrice: { amount: "46", currencyCode: "USD" },
            taxMode: "external",
          },
        },
      ],
      customData: { userId: USER, amountCents: 500, processingFeeCents: 46, feeVersion: 1 },
      currencyCode: "USD",
    });
  });

  it("creates a Paddle customer for the user email", async () => {
    createCustomer.mockResolvedValue({ id: "ctm_2" });

    await expect(createPaddleCustomer({ userId: USER, email: "user@example.com" })).resolves.toBe("ctm_2");
    expect(createCustomer).toHaveBeenCalledWith({
      email: "user@example.com",
      customData: { userId: USER },
    });
  });

  it("returns null when Paddle customer creation fails", async () => {
    createCustomer.mockRejectedValue(new Error("Paddle unavailable"));

    await expect(createPaddleCustomer({ userId: USER, email: "user@example.com" })).resolves.toBeNull();
  });

  it("scales the grossed-up processing fee with the top-up", async () => {
    await createCheckout({ userId: USER, amountCents: 5_000 });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        items: expect.arrayContaining([
          expect.objectContaining({
            price: expect.objectContaining({
              unitPrice: { amount: "181", currencyCode: "USD" },
            }),
          }),
        ]),
        customData: { userId: USER, amountCents: 5_000, processingFeeCents: 181, feeVersion: 1 },
      }),
    );
  });
});

describe("Paddle completed checkout lookup", () => {
  function transaction(overrides: Record<string, unknown> = {}) {
    return {
      id: "txn_1",
      status: "completed",
      customData: { userId: USER, amountCents: 500, processingFeeCents: 46, feeVersion: 1 },
      currencyCode: "USD",
      customerId: "ctm_1",
      items: ["500", "46"].map((amount) => ({
        quantity: 1,
        price: {
          id: `pri_${amount}`,
          productId: "pro_1",
          taxMode: "external",
          unitPrice: { currencyCode: "USD", amount },
        },
      })),
      details: {
        totals: {
          subtotal: "546",
          total: "546",
          grandTotal: "546",
          tax: "0",
          credit: "0",
          creditToBalance: "0",
          discount: "0",
          balance: "0",
          currencyCode: "USD",
        },
        lineItems: ["500", "46"].map((amount) => ({
          id: `txnitm_${amount}`,
          priceId: `pri_${amount}`,
          quantity: 1,
          totals: { subtotal: amount, total: amount, tax: "0", discount: "0" },
        })),
      },
      payments: [{ status: "captured", amount: "546" }],
      adjustments: [],
      ...overrides,
    };
  }

  it("reads the transaction from Paddle and normalizes a completed top-up", async () => {
    get.mockResolvedValue(transaction());

    await expect(completedCheckout("txn_1")).resolves.toEqual({
      transactionId: "txn_1",
      userId: USER,
      customerId: "ctm_1",
      amountCents: 500,
      lines: { principalId: "txnitm_500", feeId: "txnitm_46", principalSubtotalCents: 500 },
      adjustments: [],
      raw: transaction(),
    });
    expect(get).toHaveBeenCalledWith("txn_1", { include: ["adjustments"] });
  });

  it("brings approved adjustments into confirmation before the webhook arrives", async () => {
    get.mockResolvedValue(
      transaction({
        adjustments: [
          {
            id: "adj_1",
            transactionId: "txn_1",
            status: "approved",
            action: "refund",
            currencyCode: "USD",
            items: [{ itemId: "txnitm_500", totals: { subtotal: "500", tax: "0", total: "500" } }],
          },
        ],
      }),
    );
    await expect(completedCheckout("txn_1")).resolves.toMatchObject({
      adjustments: [{ adjustmentId: "adj_1", items: [{ itemId: "txnitm_500", subtotalCents: 500 }] }],
    });
  });

  it("fails closed on a reduced total without adjustment detail", async () => {
    const data = transaction();
    get.mockResolvedValue({ ...data, details: { ...data.details, adjustedTotals: { grandTotal: "0" } } });
    await expect(completedCheckout("txn_1")).rejects.toMatchObject({ status: 502 });
  });

  it("returns null until the transaction is completed", async () => {
    get.mockResolvedValue(transaction({ status: "ready" }));

    await expect(completedCheckout("txn_1")).resolves.toBeNull();
  });

  it("rejects a lookup failure as a retryable upstream error", async () => {
    get.mockRejectedValue(new Error("Paddle unavailable"));

    await expect(completedCheckout("txn_1")).rejects.toMatchObject({ status: 502 });
  });
});
