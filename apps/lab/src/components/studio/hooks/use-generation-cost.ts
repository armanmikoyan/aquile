"use client";

import { useMemo } from "react";
import type { ModelOption, Quote } from "@/lib/catalog/types";
import { quoteTotalFor } from "../utils";
import { audioAtom, durationAtom, resolutionAtom } from "@/lib/generations/draft";
import { useSharedState } from "@/hooks/use-shared-state";

export function useGenerationCost(model: ModelOption | null): Quote {
  const [duration] = useSharedState(durationAtom);
  const [resolution] = useSharedState(resolutionAtom);
  const [audio] = useSharedState(audioAtom);

  return useMemo(() => {
    if (!model) return { total: null, pending: false };

    return { total: quoteTotalFor(model, resolution, duration, audio), pending: false };
  }, [model, resolution, duration, audio]);
}
