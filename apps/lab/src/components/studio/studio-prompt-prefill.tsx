"use client";

import { Suspense, useLayoutEffect } from "react";
import { useSearchParams } from "next/navigation";
import { promptAtom, selectedModelAtom, taskAtom } from "@/lib/generations/draft";
import { syncStudioQuery } from "@/components/studio/studio-query";
import { useSharedState } from "@/hooks/use-shared-state";
import { STUDIO_TASKS } from "./constants";
import { supportsModelTask } from "@/lib/catalog/options";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";

/**
 * Prefills the composer from `?task=`, `?prompt=` and `?model=`. Menu links
 * carry both a task and optionally a model, and the assets empty state hands
 * over a ready-made prompt. The search param is runtime data, so the reader
 * sits behind its own boundary and never blocks the static shell.
 */
function PromptPrefill({ models, mode }: { models: readonly ModelOption[]; mode: GenerationMode }) {
  const searchParams = useSearchParams();
  const prompt = searchParams.get("prompt");
  const modelSlug = searchParams.get("model");
  const taskSlug = searchParams.get("task");
  const [, setPrompt] = useSharedState(promptAtom);
  const [, setModel] = useSharedState(selectedModelAtom);
  const [, setTask] = useSharedState(taskAtom);

  useLayoutEffect(() => {
    if (prompt) setPrompt(prompt);
  }, [prompt, setPrompt]);

  useLayoutEffect(() => {
    const requestedTask = STUDIO_TASKS[mode].find((tab) => tab.task === taskSlug)?.task;
    const requestedModel = models.find((model) => model.slug === modelSlug);
    const requestedModelTask = requestedModel
      ? STUDIO_TASKS[mode].find((tab) => supportsModelTask(requestedModel, tab.task))?.task
      : undefined;
    const task =
      requestedTask ??
      requestedModelTask ??
      STUDIO_TASKS[mode].find((tab) => models.some((model) => supportsModelTask(model, tab.task)))?.task;

    if (!task) {
      if (requestedModel) setModel(requestedModel.id);
      return;
    }

    const model =
      requestedModel && supportsModelTask(requestedModel, task)
        ? requestedModel
        : models.find((item) => supportsModelTask(item, task));

    if (!model) return;

    setModel(model.id);
    setTask(task);
    syncStudioQuery(task, model.slug);
  }, [mode, modelSlug, models, setModel, setTask, taskSlug]);

  return null;
}

export function StudioPromptPrefill({ models = [], mode }: { models?: readonly ModelOption[]; mode: GenerationMode }) {
  return (
    <Suspense fallback={null}>
      <PromptPrefill models={models} mode={mode} />
    </Suspense>
  );
}
