"use server";

import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineSend } from "@/lib/engine/data";
import type { TopUpCheckoutResult } from "./types";

/** Ask the engine for a Paddle checkout; the balance is credited by its webhook. */
export async function createTopUpCheckout(amount: number): Promise<TopUpCheckoutResult> {
  const result = await engineSend<{ checkoutUrl: string }>(ENGINE_PATHS.topUps, {
    method: "POST",
    body: { amount },
  });

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  const { checkoutUrl } = result.data;

  if (typeof checkoutUrl !== "string" || !checkoutUrl) {
    return { ok: false, status: 502, message: "The checkout could not be started." };
  }

  return { ok: true, checkoutUrl };
}
