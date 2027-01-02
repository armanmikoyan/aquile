"use server";

import { microsToUSD } from "@/lib/billing/money";
import { getPaddleConfig } from "@/lib/billing/paddle";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineSend } from "@/lib/engine/data";
import type { Balance as EngineBalance, TopUpStatus } from "@aquile/contracts/billing";
import { PRICING_COPY } from "./constants";
import type { TopUpCheckoutResult, TopUpConfirmResult } from "./types";
import { isPaddleTransactionId } from "./utils";

/** Ask the engine for a Paddle checkout; the balance is credited by its webhook. */
export async function createTopUpCheckout(amount: number): Promise<TopUpCheckoutResult> {
  const config = getPaddleConfig();
  if (!config.paddleClientToken) {
    return { ok: false, status: 503, message: PRICING_COPY.topUps.custom.unavailable };
  }

  const result = await engineSend<{ transactionId: string; checkoutUrl: string; feeCents: number }>(
    ENGINE_PATHS.topUps,
    {
      method: "POST",
      body: { amount },
    },
  );

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  const { transactionId, checkoutUrl, feeCents } = result.data;

  if (!isPaddleTransactionId(transactionId)) {
    return { ok: false, status: 502, message: "The checkout could not be started." };
  }

  if (typeof checkoutUrl !== "string" || !checkoutUrl) {
    return { ok: false, status: 502, message: "The checkout could not be started." };
  }

  if (typeof feeCents !== "number" || !Number.isInteger(feeCents) || feeCents < 0) {
    return { ok: false, status: 502, message: "The checkout could not be started." };
  }

  return { ok: true, transactionId, checkoutUrl, feeCents, ...config };
}

/** Confirm the completed checkout with the engine and read the credited balance. */
export async function confirmTopUpCheckout(transactionId: string): Promise<TopUpConfirmResult> {
  if (!isPaddleTransactionId(transactionId)) {
    return { ok: false, status: 400, message: "The payment could not be confirmed." };
  }

  const path = `${ENGINE_PATHS.topUps}/${encodeURIComponent(transactionId)}`;
  const stored = await engineSend<TopUpStatus>(path, { method: "GET" });
  if (stored.ok && stored.data.status === "refunded") return { ok: false, status: 410, message: "Payment refunded." };
  // A missing local checkout can still be recovered from the provider.
  const result = (stored.ok ? stored.data.status === "pending" : stored.status === 404)
    ? await engineSend<{ balance: EngineBalance }>(`${path}/reconciliations`, { method: "POST" })
    : stored;

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  const availableMicros = "balance" in result.data ? result.data.balance?.availableMicros : undefined;

  if (availableMicros === undefined || !Number.isSafeInteger(availableMicros)) {
    return { ok: false, status: 502, message: "The payment could not be confirmed." };
  }

  return { ok: true, balance: microsToUSD(availableMicros) };
}
