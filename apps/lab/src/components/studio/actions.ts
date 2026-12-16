"use server";

import { revalidatePath } from "next/cache";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineSend } from "@/lib/engine/data";
import { GENERATIONS_PAGE_SIZE } from "./constants";
import type {
  GenerationMode,
  DeleteGenerationResult,
  EngineGenerationPage,
  EngineGenerationView,
  GenerationResponse,
  GetGenerationResult,
  GetGenerationsResult,
  SubmitGenerationInput,
  SubmitGenerationResult,
} from "./types";

const IDEMPOTENCY_HEADER = "Idempotency-Key";

/** Re-render the media lists so a finished generation shows up on the next visit. */
export async function revalidateUserMedia(): Promise<void> {
  revalidatePath("/assets");
  revalidatePath("/favorites");
  revalidatePath("/create/video");
  revalidatePath("/create/image");
  revalidatePath("/create/audio");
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

export async function getGeneration(id: string): Promise<GetGenerationResult> {
  const result = await engineSend<{ generation: EngineGenerationView }>(
    `${ENGINE_PATHS.generations}/${encodeURIComponent(id)}`,
    {},
  );

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  return { ok: true, generation: result.data.generation };
}

export async function getActiveGenerations(): Promise<GetGenerationsResult> {
  const result = await engineSend<{ generations: EngineGenerationView[] }>(
    `${ENGINE_PATHS.generations}?status=active`,
    {},
  );

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  return { ok: true, generations: result.data.generations, nextCursor: null, total: result.data.generations.length };
}

/** One page of the mode's generation history, newest first. */
export async function getGenerations(mode: GenerationMode, cursor: string | null): Promise<GetGenerationsResult> {
  const params = new URLSearchParams({ status: "succeeded", mode, limit: String(GENERATIONS_PAGE_SIZE) });
  if (cursor) params.set("cursor", cursor);

  const result = await engineSend<EngineGenerationPage>(`${ENGINE_PATHS.generations}?${params.toString()}`, {});

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  return {
    ok: true,
    generations: result.data.generations,
    nextCursor: result.data.nextCursor,
    total: result.data.total,
  };
}
