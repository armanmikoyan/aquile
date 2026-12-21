"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "jotai";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";
import { modelsForMode } from "@/lib/catalog/options";
import { aspectRatioAtom, audioAtom, durationAtom, resolutionAtom, selectedModelAtom } from "@/lib/generations/draft";
import { useSharedState } from "@/hooks/use-shared-state";

export function useSelectedModel(mode: GenerationMode, catalog: readonly ModelOption[]) {
  const store = useStore();
  const models = useMemo(() => modelsForMode(catalog, mode), [catalog, mode]);
  const [modelId, setModelId] = useSharedState(selectedModelAtom);
  const [aspect, setAspect] = useSharedState(aspectRatioAtom);
  const [duration, setDuration] = useSharedState(durationAtom);
  const [resolution, setResolution] = useSharedState(resolutionAtom);
  const [audio, setAudio] = useSharedState(audioAtom);

  const selectedModel = models.find((item) => item.id === modelId) ?? models[0] ?? null;

  useEffect(() => {
    // Query prefill or login resume may have just replaced the whole selection.
    if (!selectedModel || store.get(selectedModelAtom) !== modelId) return;

    const caps = selectedModel.capabilities;
    const nextResolution = caps.resolutions.includes(resolution) ? resolution : caps.resolutions[0];
    const ratios = caps.aspectRatiosByResolution?.[nextResolution] ?? caps.aspectRatios;
    if (ratios.length > 0 && !ratios.includes(aspect)) {
      setAspect(ratios[0]);
    }
    if (caps.durationsSeconds.length > 0 && !caps.durationsSeconds.includes(duration)) {
      setDuration(caps.durationsSeconds[0]);
    }
    if (nextResolution && resolution !== nextResolution) {
      setResolution(nextResolution);
    }
    if (!caps.audio && audio) {
      setAudio(false);
    }
  }, [
    store,
    modelId,
    selectedModel,
    aspect,
    duration,
    resolution,
    audio,
    setAspect,
    setDuration,
    setResolution,
    setAudio,
  ]);

  return { activeModels: models, selectedModel, setModel: setModelId };
}
