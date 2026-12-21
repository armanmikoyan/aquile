import "server-only";
import type { GenerationHistory } from "@aquile/contracts/generations";
import { ASSET_ID_PATTERN, STATUS_BATCH_SIZE } from "@/lib/media/constants";
import { engineGet, engineSend } from "@/lib/engine/data";
import type { EngineGenerationView, StatusResult, StatusPage } from "@/lib/generations/types";
import type { GenerationMode } from "@/lib/catalog/types";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { GENERATION_MODES, GENERATIONS_PAGE_SIZE } from "./constants";

export function historyPath(mode: GenerationMode, cursor?: string | null) {
  const params = new URLSearchParams({ status: "succeeded", mode, limit: String(GENERATIONS_PAGE_SIZE) });
  if (cursor) params.set("cursor", cursor);
  return `${ENGINE_PATHS.generations}?${params}`;
}

export async function studioHistory(mode: GenerationMode) {
  const page = await engineGet<GenerationHistory<EngineGenerationView>>(
    `${ENGINE_PATHS.generations}/history?mode=${mode}&limit=${GENERATIONS_PAGE_SIZE}`,
  );
  return { owner: page?.ownerId ?? null, history: page?.generations ?? [], cursor: page?.nextCursor ?? null };
}

export function generationListPath(params: URLSearchParams) {
  if (!params.has("ids")) {
    const mode = GENERATION_MODES.find((value) => value === params.get("mode"));
    return mode ? historyPath(mode, params.get("cursor")) : null;
  }
  const batch = params.get("ids")?.split(",");
  if (
    params.has("mode") ||
    params.has("cursor") ||
    !batch ||
    batch.length > STATUS_BATCH_SIZE ||
    !batch.every((id) => ASSET_ID_PATTERN.test(id))
  )
    return null;
  return `${ENGINE_PATHS.generations}?${new URLSearchParams({ ids: batch.join(",") })}`;
}

export async function readGenerations(path: string): Promise<StatusResult> {
  const result = await engineSend<StatusPage>(path, {});
  if (!result.ok) return { ok: false, status: result.status, message: result.message };
  return { ok: true, ...result.data };
}
