import { describe, expect, it, vi } from "vitest";
import { ENGINE_PATHS } from "@/lib/engine/constants";

const engineSendMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/engine/data", () => ({ engineSend: engineSendMock }));

import { createTopUpCheckout } from "./actions";

describe("top-up checkout action", () => {
  it("posts the chosen amount and returns the checkout URL", async () => {
    engineSendMock.mockResolvedValue({ ok: true, data: { checkoutUrl: "https://checkout.paddle.test/txn_1" } });

    await expect(createTopUpCheckout(50)).resolves.toEqual({
      ok: true,
      checkoutUrl: "https://checkout.paddle.test/txn_1",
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

  it("rejects a checkout response without a URL", async () => {
    engineSendMock.mockResolvedValue({ ok: true, data: {} });

    await expect(createTopUpCheckout(50)).resolves.toEqual({
      ok: false,
      status: 502,
      message: "The checkout could not be started.",
    });
  });
});
