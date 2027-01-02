import { randomUUID } from "node:crypto";
import { type Balance, billing } from "@/modules/billing";
import { FAKE_TOP_UP } from "./constants";

/** Credit the balance as if a payment had been confirmed; no payment provider is involved. */
export async function topUp(userId: string, amountMicros: number): Promise<Balance> {
  return billing.topUp({ userId, amountMicros, reference: `${FAKE_TOP_UP.referencePrefix}:${randomUUID()}` });
}
