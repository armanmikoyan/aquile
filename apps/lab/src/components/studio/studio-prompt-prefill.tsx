"use client";

import { Suspense, useLayoutEffect } from "react";
import { useSearchParams } from "next/navigation";
import { promptAtom, resolutionAtom, selectedModelAtom, taskAtom } from "@/lib/generations/draft";
import { syncStudioQuery } from "@/components/studio/studio-query";
import { useSharedState } from "@/hooks/use-shared-state";
import { scenePrompt } from "./recreate-selection";
import { resolveStudioSelection } from "./studio-selection";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";

// Keep the shared draft in sync on client navigation and history changes.
function PromptPrefill({ models, mode }: { models: readonly ModelOption[]; mode: GenerationMode }) {
  const searchParams = useSearchParams();
  const restoring = searchParams.has("recreate");
  const prompt = restoring ? null : searchParams.get("prompt");
  const modelSlug = searchParams.get("model");
  const taskSlug = searchParams.get("task");
  const resolution = searchParams.get("resolution");
  const [, setPrompt] = useSharedState(promptAtom);
  const [, setModel] = useSharedState(selectedModelAtom);
  const [, setTask] = useSharedState(taskAtom);
  const [, setResolution] = useSharedState(resolutionAtom);

  useLayoutEffect(() => {
    if (prompt) setPrompt(prompt);
    else if (!restoring && taskSlug === "character_swap") setPrompt((current) => current || scenePrompt("video"));
  }, [prompt, restoring, taskSlug, setPrompt]);

  useLayoutEffect(() => {
    if (restoring) return;
    const query = new URLSearchParams({ model: modelSlug ?? "", task: taskSlug ?? "", resolution: resolution ?? "" });
    const selection = resolveStudioSelection(mode, models, query);
    if (!selection) return;
    if (selection.resolution) setResolution(selection.resolution);
    setModel(selection.modelId);
    if (!selection.task) return;
    setTask(selection.task);
    syncStudioQuery(selection.task, selection.slug, selection.resolution);
  }, [restoring, mode, modelSlug, models, resolution, setModel, setResolution, setTask, taskSlug]);

  return null;
}

export function StudioPromptPrefill({ models = [], mode }: { models?: readonly ModelOption[]; mode: GenerationMode }) {
  return (
    <Suspense fallback={null}>
      <PromptPrefill models={models} mode={mode} />
    </Suspense>
  );
}
