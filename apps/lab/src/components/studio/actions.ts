"use server";
import { USER_MEDIA_TAG } from "@/lib/media/constants";
import { updateTag } from "next/cache";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineSend } from "@/lib/engine/data";
import type { SubmitGenerationInput, SubmitGenerationResult } from "./types";
import type { DeleteGenerationResult, GenerationResponse } from "@/lib/generations/types";

const IDEMPOTENCY_HEADER = "Idempotency-Key";

export async function revalidateUserMedia(): Promise<void> {
  updateTag(USER_MEDIA_TAG);
}

/** Create a generation from the studio; the idempotency key makes a retried press safe. */
export async function submitGeneration(input: SubmitGenerationInput): Promise<SubmitGenerationResult> {
  const result = await engineSend<GenerationResponse>(ENGINE_PATHS.generations, {
    method: "POST",
    headers: { [IDEMPOTENCY_HEADER]: input.idempotencyKey },
    body: {
      kind: "create",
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
