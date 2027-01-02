"use client";

import { Suspense, useLayoutEffect } from "react";
import { taskFromPath } from "./studio-path";
import { usePathname, useSearchParams } from "next/navigation";
import { promptAtom, resolutionAtom, selectedModelAtom, taskAtom } from "@/lib/generations/draft";
import { syncStudioQuery } from "@/components/studio/studio-query";
import { useSharedState } from "@/hooks/use-shared-state";

import { resolveStudioSelection } from "./studio-selection";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";

// Keep the shared draft in sync on client navigation and history changes.
function PromptPrefill({ models, mode }: { models: readonly ModelOption[]; mode: GenerationMode }) {
  const searchParams = useSearchParams();
  const prompt = searchParams.get("prompt");
  const modelSlug = searchParams.get("model");
  const taskSlug = taskFromPath(mode, usePathname(), searchParams.get("preset"));
  const resolution = searchParams.get("resolution");
  const [, setPrompt] = useSharedState(promptAtom);
  const [, setModel] = useSharedState(selectedModelAtom);
  const [, setTask] = useSharedState(taskAtom);
  const [, setResolution] = useSharedState(resolutionAtom);

  useLayoutEffect(() => {
    if (taskSlug === "character_swap") setPrompt("");
    else if (prompt) setPrompt(prompt);
  }, [prompt, taskSlug, setPrompt]);

  useLayoutEffect(() => {
    const query = new URLSearchParams({ model: modelSlug ?? "", task: taskSlug ?? "", resolution: resolution ?? "" });
    const selection = resolveStudioSelection(mode, models, query);
    if (!selection) return;
    if (selection.resolution) setResolution(selection.resolution);
    setModel(selection.modelId);
    if (!selection.task) return;
    setTask(selection.task);
    syncStudioQuery(mode, selection.task, selection.slug, selection.resolution);
  }, [mode, modelSlug, models, resolution, setModel, setResolution, setTask, taskSlug]);

  return null;
}

export function StudioPromptPrefill({ models = [], mode }: { models?: readonly ModelOption[]; mode: GenerationMode }) {
  return (
    <Suspense fallback={null}>
      <PromptPrefill models={models} mode={mode} />
    </Suspense>
  );
}
