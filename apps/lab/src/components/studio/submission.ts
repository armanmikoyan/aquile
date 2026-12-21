import { MICROS_PER_USD } from "@/lib/billing/money";
import type { StudioRender, SubmitGenerationInput } from "./types";

export function prepareSubmission(
  generation: Pick<SubmitGenerationInput, "prompt" | "modelId" | "inputs" | "settings">,
  modelName: string,
  total: number | null,
  retry: { payload: string; key: string } | null,
) {
  const payload = {
    ...generation,
    maxPriceMicros: total === null ? undefined : Math.round(total * MICROS_PER_USD),
  };
  const fingerprint = JSON.stringify(payload);
  const key = retry?.payload === fingerprint ? retry.key : crypto.randomUUID();
  const localId = crypto.randomUUID();

  const render: StudioRender = {
    id: localId,
    generationId: null,
    ...generation,
    modelName,
    status: "submitting",
    price: total ?? 0,
    createdAt: new Date().toISOString(),
    output: null,
    failureCode: null,
  };

  return { render, input: { ...payload, idempotencyKey: key }, retry: { payload: fingerprint, key } };
}

type Retry = ReturnType<typeof prepareSubmission>["retry"];
const fallback = new Map<string, Retry>();

/** Only ambiguous submissions survive a refresh. Scope retries to the signed-in owner. */
export function submissionRetry(owner: string, mode: string) {
  const key = "generation:" + owner + ":" + mode;
  let current = fallback.get(key) ?? null;
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (typeof saved?.payload === "string" && typeof saved.key === "string") current = saved;
  } catch {
    /* Storage can be disabled. */
  }
  return {
    current,
    save(value: Retry | null) {
      if (value) fallback.set(key, value);
      else fallback.delete(key);
      try {
        if (value) sessionStorage.setItem(key, JSON.stringify(value));
        else sessionStorage.removeItem(key);
      } catch {
        /* The in-memory copy remains available. */
      }
    },
  };
}
