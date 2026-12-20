// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { ENGINE_PATHS } from "@/lib/engine/constants";

const engineSendMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/engine/data", () => ({ engineSend: engineSendMock }));

import { confirmTopUpCheckout, createTopUpCheckout } from "./actions";

describe("top-up checkout action", () => {
  it("posts the chosen amount and returns the transaction checkout", async () => {
    engineSendMock.mockResolvedValue({
      ok: true,
      data: {
        transactionId: "txn_1",
        checkoutUrl: "https://checkout.paddle.test/txn_1",
        feeCents: 176,
      },
    });

    await expect(createTopUpCheckout(50)).resolves.toEqual({
      ok: true,
      transactionId: "txn_1",
      checkoutUrl: "https://checkout.paddle.test/txn_1",
      feeCents: 176,
    });
    expect(engineSendMock).toHaveBeenCalledWith(ENGINE_PATHS.topUps, {
      method: "POST",
      body: { amount: 50 },
    });
  });

  it("passes a failure back to the caller", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 401, message: "Unauthorized" });

    await expect(createTopUpCheckout(50)).resolves.toEqual({
      ok: false,
      status: 401,
      message: "Unauthorized",
    });
  });

  it("rejects a checkout response without a transaction ID or URL", async () => {
    engineSendMock.mockResolvedValue({ ok: true, data: { transactionId: "txn_1" } });

    await expect(createTopUpCheckout(50)).resolves.toEqual({
      ok: false,
      status: 502,
      message: "The checkout could not be started.",
    });
  });

  it("rejects a checkout response without a valid fee", async () => {
    engineSendMock.mockResolvedValue({
      ok: true,
      data: {
        transactionId: "txn_1",
        checkoutUrl: "https://checkout.paddle.test/txn_1",
        feeCents: -1,
      },
    });

    await expect(createTopUpCheckout(50)).resolves.toEqual({
      ok: false,
      status: 502,
      message: "The checkout could not be started.",
    });
  });
});

describe("top-up confirmation action", () => {
  it("confirms the checkout with the engine and returns the credited balance", async () => {
    engineSendMock.mockResolvedValue({
      ok: true,
      data: { balance: { availableMicros: 15_000_000, reservedMicros: 0, currency: "USD" } },
    });

    await expect(confirmTopUpCheckout("txn_1")).resolves.toEqual({ ok: true, balance: 15 });
    expect(engineSendMock).toHaveBeenCalledWith(`${ENGINE_PATHS.topUps}/txn_1/confirm`, { method: "POST" });
  });

  it("passes a confirm failure back to the caller", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 409, message: "Still confirming." });

    await expect(confirmTopUpCheckout("txn_1")).resolves.toEqual({
      ok: false,
      status: 409,
      message: "Still confirming.",
    });
  });

  it("rejects an invalid balance and an empty transaction id", async () => {
    engineSendMock.mockResolvedValue({ ok: true, data: { balance: { availableMicros: "nope" } } });

    await expect(confirmTopUpCheckout("txn_1")).resolves.toMatchObject({ ok: false, status: 502 });
    engineSendMock.mockClear();
    await expect(confirmTopUpCheckout(" ")).resolves.toMatchObject({ ok: false, status: 400 });
    expect(engineSendMock).not.toHaveBeenCalled();
  });
});
