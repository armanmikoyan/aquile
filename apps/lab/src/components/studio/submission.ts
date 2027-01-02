import { MICROS_PER_USD } from "@/lib/billing/money";
import type { StudioRender, SubmitGenerationInput } from "./types";

export function prepareSubmission(
  generation: Pick<SubmitGenerationInput, "prompt" | "modelId" | "inputs" | "settings">,
  modelName: string,
  total: number | null,
  retries: ReadonlyMap<string, string>,
) {
  const payload = {
    ...generation,
    maxPriceMicros: total === null ? undefined : Math.round(total * MICROS_PER_USD),
  };
  const fingerprint = JSON.stringify(payload);
  const key = retries.get(fingerprint) ?? crypto.randomUUID();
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
