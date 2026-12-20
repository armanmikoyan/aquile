"use server";

import { microsToUSD } from "@/lib/billing/money";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineSend } from "@/lib/engine/data";
import type { Balance as EngineBalance } from "@aquile/contracts/billing";
import type { TopUpCheckoutResult, TopUpConfirmResult } from "./types";

/** Ask the engine for a Paddle checkout; the balance is credited by its webhook. */
export async function createTopUpCheckout(amount: number): Promise<TopUpCheckoutResult> {
  const result = await engineSend<{ transactionId: string; checkoutUrl: string; feeCents: number }>(
    ENGINE_PATHS.topUps,
    {
      method: "POST",
      body: { amount },
    },
  );

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  const { transactionId, checkoutUrl, feeCents } = result.data;

  if (typeof transactionId !== "string" || !transactionId) {
    return { ok: false, status: 502, message: "The checkout could not be started." };
  }

  if (typeof checkoutUrl !== "string" || !checkoutUrl) {
    return { ok: false, status: 502, message: "The checkout could not be started." };
  }

  if (typeof feeCents !== "number" || !Number.isInteger(feeCents) || feeCents < 0) {
    return { ok: false, status: 502, message: "The checkout could not be started." };
  }

  return { ok: true, transactionId, checkoutUrl, feeCents };
}

/** Read the current balance without refreshing the route. */
export async function fetchTopUpBalance(): Promise<TopUpConfirmResult> {
  const result = await engineSend<{ balance: EngineBalance }>(ENGINE_PATHS.balance, { method: "GET" });

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  const availableMicros = result.data?.balance?.availableMicros;

  if (typeof availableMicros !== "number" || !Number.isFinite(availableMicros) || availableMicros < 0) {
    return { ok: false, status: 502, message: "The payment could not be confirmed." };
  }

  return { ok: true, balance: microsToUSD(availableMicros) };
}

/** Confirm the completed checkout with the engine and read the credited balance. */
export async function confirmTopUpCheckout(transactionId: string): Promise<TopUpConfirmResult> {
  if (typeof transactionId !== "string" || transactionId.trim() === "") {
    return { ok: false, status: 400, message: "The payment could not be confirmed." };
  }

  const result = await engineSend<{ balance: EngineBalance }>(
    `${ENGINE_PATHS.topUps}/${encodeURIComponent(transactionId)}/confirm`,
    { method: "POST" },
  );

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  const availableMicros = result.data?.balance?.availableMicros;

  if (typeof availableMicros !== "number" || !Number.isFinite(availableMicros) || availableMicros < 0) {
    return { ok: false, status: 502, message: "The payment could not be confirmed." };
  }

  return { ok: true, balance: microsToUSD(availableMicros) };
}
