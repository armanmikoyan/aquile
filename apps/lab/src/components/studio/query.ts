import "server-only";
import { engineSend } from "@/lib/engine/data";
import type { EngineGenerationPage, GetGenerationsResult } from "./types";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { GENERATIONS_PAGE_SIZE } from "./constants";
import type { GenerationMode } from "./types";

export function historyPath(mode: GenerationMode, cursor?: string | null) {
  const params = new URLSearchParams({ status: "succeeded", mode, limit: String(GENERATIONS_PAGE_SIZE) });
  if (cursor) params.set("cursor", cursor);
  return `${ENGINE_PATHS.generations}?${params}`;
}

export async function readGenerations(path: string): Promise<GetGenerationsResult> {
  const result = await engineSend<EngineGenerationPage>(path, {});
  if (!result.ok) return { ok: false, status: result.status, message: result.message };
  return { ok: true, ...result.data };
}
