"use client";

import type { GenerationTask } from "@/lib/catalog/types";

export function syncStudioQuery(task: GenerationTask | null, modelSlug: string | null, resolution?: string | null) {
  const params = new URLSearchParams();
  if (task) params.set("task", task);
  if (modelSlug) params.set("model", modelSlug);
  if (resolution) params.set("resolution", resolution);

  const current = new URLSearchParams(window.location.search);
  for (const [key, value] of current) {
    if (
      current.has("recreate") &&
      ["recreate", "scene", "source", "aspect", "duration", "upload", "prompt"].includes(key)
    )
      continue;
    if (key === "task" || key === "model") continue;
    if (key === "resolution" && resolution !== undefined) continue;
    params.append(key, value);
  }

  const query = params.toString();
  if (query === window.location.search.slice(1)) return;

  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
  );
}
