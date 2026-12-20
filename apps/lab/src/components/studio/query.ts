import "server-only";
import { ASSET_ID_PATTERN, STATUS_BATCH_SIZE } from "@/lib/media/constants";
import { engineSend } from "@/lib/engine/data";
import type { EngineGenerationPage, GetGenerationsResult } from "@/lib/generations/types";
import type { GenerationMode } from "@/lib/catalog/types";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { GENERATION_MODES, GENERATIONS_PAGE_SIZE } from "./constants";

export function historyPath(mode: GenerationMode, cursor?: string | null) {
  const params = new URLSearchParams({ status: "succeeded", mode, limit: String(GENERATIONS_PAGE_SIZE) });
  if (cursor) params.set("cursor", cursor);
  return `${ENGINE_PATHS.generations}?${params}`;
}

export function generationListPath(params: URLSearchParams) {
  switch (params.get("resource")) {
    case "history": {
      const mode = GENERATION_MODES.find((value) => value === params.get("mode"));
      return mode ? historyPath(mode, params.get("cursor")) : null;
    }
    case "status": {
      const batch = params.get("ids")?.split(",");
      if (!batch || batch.length > STATUS_BATCH_SIZE || !batch.every((id) => ASSET_ID_PATTERN.test(id))) return null;

      const query = new URLSearchParams({ ids: batch.join(",") });
      return `${ENGINE_PATHS.generations}?${query}`;
    }
    default:
      return null;
  }
}

export async function readGenerations(path: string): Promise<GetGenerationsResult> {
  const result = await engineSend<EngineGenerationPage>(path, {});
  if (!result.ok) return { ok: false, status: result.status, message: result.message };
  return { ok: true, ...result.data };
}
