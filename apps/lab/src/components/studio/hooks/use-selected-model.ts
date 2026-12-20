"use client";

import { useEffect, useMemo } from "react";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";
import { modelsForMode } from "@/lib/catalog/options";
import { aspectRatioAtom, audioAtom, durationAtom, resolutionAtom, selectedModelAtom } from "../state";
import { useSharedState } from "@/hooks/use-shared-state";

export function useSelectedModel(mode: GenerationMode, catalog: readonly ModelOption[]) {
  const models = useMemo(() => modelsForMode(catalog, mode), [catalog, mode]);
  const [modelId, setModelId] = useSharedState(selectedModelAtom);
  const [aspect, setAspect] = useSharedState(aspectRatioAtom);
  const [duration, setDuration] = useSharedState(durationAtom);
  const [resolution, setResolution] = useSharedState(resolutionAtom);
  const [audio, setAudio] = useSharedState(audioAtom);

  const selectedModel = models.find((item) => item.id === modelId) ?? models[0] ?? null;

  useEffect(() => {
    if (!selectedModel) return;

    const caps = selectedModel.capabilities;
    if (caps.aspectRatios.length > 0 && !caps.aspectRatios.includes(aspect)) {
      setAspect(caps.aspectRatios[0]);
    }
    if (caps.durationsSeconds.length > 0 && !caps.durationsSeconds.includes(duration)) {
      setDuration(caps.durationsSeconds[0]);
    }
    if (caps.resolutions.length > 0 && !caps.resolutions.includes(resolution)) {
      setResolution(caps.resolutions[0]);
    }
    if (!caps.audio && audio) {
      setAudio(false);
    }
  }, [selectedModel, aspect, duration, resolution, audio, setAspect, setDuration, setResolution, setAudio]);

  return { activeModels: models, selectedModel, setModel: setModelId };
}
