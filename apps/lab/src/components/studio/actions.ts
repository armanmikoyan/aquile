"use server";
import { USER_MEDIA_TAG } from "@/lib/media/constants";
import { updateTag } from "next/cache";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineSend } from "@/lib/engine/data";
import type { Balance } from "@aquile/contracts/billing";
import { microsToUSD } from "@/lib/billing/money";
import type { SubmitGenerationInput, SubmitGenerationResult } from "./types";
import type { DeleteGenerationResult, GenerationResponse } from "@/lib/generations/types";

const IDEMPOTENCY_HEADER = "Idempotency-Key";

export async function revalidateUserMedia(): Promise<void> {
  updateTag(USER_MEDIA_TAG);
}

/** Keep the last confirmed balance on a failed read rather than reporting zero. */
export async function readStudioBalance(): Promise<number | null> {
  const result = await engineSend<{ balance: Balance }>(ENGINE_PATHS.balance, { method: "GET" });
  if (!result.ok) return null;
  const micros = result.data.balance.availableMicros;
  return Number.isSafeInteger(micros) ? microsToUSD(micros) : null;
}

/** Create a generation from the studio; the idempotency key makes a retried press safe. */
export async function submitGeneration(input: SubmitGenerationInput): Promise<SubmitGenerationResult> {
  const result = await engineSend<GenerationResponse>(ENGINE_PATHS.generations, {
    method: "POST",
    headers: { [IDEMPOTENCY_HEADER]: input.idempotencyKey },
    body: {
      kind: "create",
      maxPriceMicros: input.maxPriceMicros,
      prompt: input.prompt,
      modelId: input.modelId,
      settings: input.settings,
      inputs: input.inputs,
    },
  });

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  return { ok: true, generation: result.data.generation };
}

/** Remove one finished generation and its output asset, then refresh the media lists. */
export async function deleteGeneration(id: string): Promise<DeleteGenerationResult> {
  const result = await engineSend<undefined>(`${ENGINE_PATHS.generations}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  await revalidateUserMedia();

  return { ok: true };
}
