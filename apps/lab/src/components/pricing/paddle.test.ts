// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const initializePaddleMock = vi.hoisted(() => vi.fn());
const openMock = vi.hoisted(() => vi.fn());
const closeMock = vi.hoisted(() => vi.fn());

vi.mock("@paddle/paddle-js", () => ({
  initializePaddle: initializePaddleMock,
}));

beforeEach(() => {
  vi.resetModules();
  initializePaddleMock.mockReset();
  openMock.mockReset();
  closeMock.mockReset();
  initializePaddleMock.mockResolvedValue({ Checkout: { open: openMock, close: closeMock } });
});

describe("initializePaddleCheckout", () => {
  it("does not initialise without a client token", async () => {
    const { initializePaddleCheckout } = await import("./paddle");

    await expect(initializePaddleCheckout({ token: "", onEvent: vi.fn() })).resolves.toBeUndefined();
    expect(initializePaddleMock).not.toHaveBeenCalled();
  });

  it("initialises the inline one-page checkout with the dialog handler", async () => {
    const { initializePaddleCheckout } = await import("./paddle");
    const onEvent = vi.fn();

    await initializePaddleCheckout({ token: "test_token", onEvent });

    expect(initializePaddleMock).toHaveBeenCalledWith(
      expect.objectContaining({
        token: "test_token",
        environment: "sandbox",
        eventCallback: onEvent,
        checkout: {
          settings: expect.objectContaining({
            displayMode: "inline",
            variant: "one-page",
            frameTarget: "paddle-top-up-frame",
            showAddDiscounts: false,
            showAddTaxId: false,
            allowedPaymentMethods: ["card", "apple_pay", "google_pay"],
          }),
        },
      }),
    );
  });

  it("uses production for a live token", async () => {
    const { initializePaddleCheckout } = await import("./paddle");

    await initializePaddleCheckout({ token: "live_token", onEvent: vi.fn() });

    expect(initializePaddleMock.mock.calls[0]?.[0]).toMatchObject({ environment: "production" });
  });

  it("uses the explicit environment over the token prefix", async () => {
    const { initializePaddleCheckout } = await import("./paddle");

    await initializePaddleCheckout({ token: "test_token", environment: "production", onEvent: vi.fn() });

    expect(initializePaddleMock.mock.calls[0]?.[0]).toMatchObject({ environment: "production" });
  });
});

describe("openPaddleCheckout", () => {
  it("opens the inline checkout for the transaction", async () => {
    const { openPaddleCheckout } = await import("./paddle");
    const instance = { Checkout: { open: openMock, close: closeMock } };

    expect(openPaddleCheckout(instance as never, "txn_1")).toBe(true);
    expect(openMock).toHaveBeenCalledWith({ transactionId: "txn_1" });
  });

  it("reports a missing Paddle instance", async () => {
    const { openPaddleCheckout } = await import("./paddle");

    expect(openPaddleCheckout(undefined, "txn_1")).toBe(false);
    expect(openMock).not.toHaveBeenCalled();
  });
});

describe("closePaddleCheckout", () => {
  it("closes the inline checkout", async () => {
    const { closePaddleCheckout } = await import("./paddle");

    closePaddleCheckout({ Checkout: { open: openMock, close: closeMock } } as never);

    expect(closeMock).toHaveBeenCalledOnce();
  });
});

describe("paddleCheckoutTotals", () => {
  it("reads the checkout tax and total", async () => {
    const { paddleCheckoutTotals } = await import("./paddle");

    expect(
      paddleCheckoutTotals({
        name: "checkout.updated",
        data: { totals: { tax: 5.32, total: 65.32 } },
      } as never),
    ).toEqual({ taxCents: 532, totalCents: 6532 });
  });

  it("ignores events without usable totals", async () => {
    const { paddleCheckoutTotals } = await import("./paddle");

    expect(paddleCheckoutTotals({ name: "checkout.loaded" } as never)).toBeNull();
    expect(
      paddleCheckoutTotals({ name: "checkout.updated", data: { totals: { tax: "n/a", total: "n/a" } } } as never),
    ).toBeNull();
  });
});
