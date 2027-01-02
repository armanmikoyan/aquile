// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ENGINE_PATHS } from "@/lib/engine/constants";

const engineSendMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/engine/data", () => ({ engineSend: engineSendMock }));

import { confirmTopUpCheckout, createTopUpCheckout } from "./actions";

describe("top-up checkout action", () => {
  beforeEach(() => {
    engineSendMock.mockReset();
    vi.stubEnv("NEXT_PUBLIC_PADDLE_CLIENT_TOKEN", " ");
    vi.stubEnv("PADDLE_CLIENT_TOKEN", "test_runtime");
    vi.stubEnv("AQUILE_ENV", "development");
    vi.stubEnv("PADDLE_ENVIRONMENT", "sandbox");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("does not create an unusable checkout when the client token is missing", async () => {
    vi.stubEnv("PADDLE_CLIENT_TOKEN", "");
    await expect(createTopUpCheckout(50)).resolves.toMatchObject({ ok: false, status: 503 });
    expect(engineSendMock).not.toHaveBeenCalled();
  });

  it.each([
    ["development", "sandbox", "live_example"],
    ["production", "production", "test_example"],
    ["development", "production", "test_example"],
  ])("blocks mismatched checkout configuration for %s and %s", async (app, environment, token) => {
    vi.stubEnv("AQUILE_ENV", app);
    vi.stubEnv("PADDLE_ENVIRONMENT", environment);
    vi.stubEnv("PADDLE_CLIENT_TOKEN", token);
    await expect(createTopUpCheckout(50)).resolves.toMatchObject({ ok: false, status: 503 });
    expect(engineSendMock).not.toHaveBeenCalled();
  });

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
      paddleClientToken: "test_runtime",
      paddleEnvironment: "sandbox",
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
  it("accepts a confirmed top-up that still leaves outstanding debt", async () => {
    engineSendMock.mockResolvedValue({ ok: true, data: { balance: { availableMicros: -1 } } });
    await expect(confirmTopUpCheckout("txn_1")).resolves.toEqual({ ok: true, balance: -0.000001 });
  });

  it("confirms the checkout with the engine and returns the credited balance", async () => {
    engineSendMock.mockResolvedValueOnce({ ok: true, data: { status: "pending" } });
    engineSendMock.mockResolvedValue({
      ok: true,
      data: { balance: { availableMicros: 15_000_000, reservedMicros: 0, currency: "USD" } },
    });

    await expect(confirmTopUpCheckout("txn_1")).resolves.toEqual({ ok: true, balance: 15 });
    expect(engineSendMock).toHaveBeenCalledWith(`${ENGINE_PATHS.topUps}/txn_1/reconciliations`, { method: "POST" });
  });

  it("uses the webhook result without starting reconciliation", async () => {
    engineSendMock.mockResolvedValueOnce({
      ok: true,
      data: { status: "credited", balance: { availableMicros: 2000000 } },
    });
    await expect(confirmTopUpCheckout("txn_1")).resolves.toEqual({ ok: true, balance: 2 });
    expect(engineSendMock).toHaveBeenCalledTimes(1);
    expect(engineSendMock).toHaveBeenCalledWith(`${ENGINE_PATHS.topUps}/txn_1`, { method: "GET" });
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
