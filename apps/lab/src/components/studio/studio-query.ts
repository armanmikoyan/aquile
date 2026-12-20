"use client";

import type { GenerationTask } from "@/lib/catalog/types";

export function syncStudioQuery(task: GenerationTask | null, modelSlug: string | null) {
  const params = new URLSearchParams();
  if (task) params.set("task", task);
  if (modelSlug) params.set("model", modelSlug);

  for (const [key, value] of new URLSearchParams(window.location.search)) {
    if (key !== "task" && key !== "model") params.append(key, value);
  }

  const query = params.toString();
  if (query === window.location.search.slice(1)) return;

  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
  );
}
