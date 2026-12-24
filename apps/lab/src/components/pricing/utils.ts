import type { ModelOption } from "@/lib/catalog/types";

export function isPaddleTransactionId(value: unknown): value is string {
  return typeof value === "string" && /^txn_[a-z0-9]{1,26}$/.test(value);
}

/** Whole example outputs the amount buys: clips of the example length for video, single images for image models. */
export function modelCapacity(model: ModelOption | undefined, amount: number) {
  const price = model?.example.total ?? 0;

  return price > 0 ? Math.floor(amount / price) : 0;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function easeOut(t: number) {
  return 1 - (1 - t) ** 3;
}
