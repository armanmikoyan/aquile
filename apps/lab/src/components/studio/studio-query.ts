"use client";

import { studioPath } from "./studio-path";
import type { GenerationMode, GenerationTask } from "@/lib/catalog/types";

export function syncStudioQuery(
  mode: GenerationMode,
  task: GenerationTask | null,
  modelSlug: string | null,
  resolution?: string | null,
) {
  const params = new URLSearchParams();

  if (modelSlug) params.set("model", modelSlug);
  if (resolution) params.set("resolution", resolution);

  const current = new URLSearchParams(window.location.search);
  for (const [key, value] of current) {
    if (key === "prompt" && task === "character_swap") continue;
    if (key === "preset" || key === "task" || key === "model") continue;
    if (key === "resolution" && resolution !== undefined) continue;
    params.append(key, value);
  }

  const url = studioPath(mode, task, params);
  if (url === window.location.pathname + window.location.search) return;
  window.history.replaceState(null, "", url + window.location.hash);
}
