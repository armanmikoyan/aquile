"use client";

import { useSelectedModel } from "./hooks/use-selected-model";
import { StudioPromptPrefill } from "./studio-prompt-prefill";
import { StudioUnavailable } from "./studio-unavailable";
import { StudioWorkspace } from "./studio-workspace";
import type { StudioProps } from "./types";

export function Studio({
  initialMode,
  openControls,
  sceneId,
  models = [],
  takes,
  presets,
  assets,
  favorites,
  initialAssetsCursor,
  initialFavoritesCursor,
  catalogPending,
  historyPending,
  initialGenerations,
  initialGenerationsCursor,
}: StudioProps) {
  const { activeModels, selectedModel } = useSelectedModel(initialMode, models);

  if (!selectedModel) {
    return (
      <>
        <StudioPromptPrefill models={models} mode={initialMode} />
        <StudioUnavailable initialMode={initialMode} />
      </>
    );
  }

  return (
    <>
      <StudioPromptPrefill models={activeModels} mode={initialMode} />
      <StudioWorkspace
        key={initialMode}
        sceneId={sceneId}
        openControls={openControls}
        catalog={models}
        initialMode={initialMode}
        models={activeModels}
        selectedModel={selectedModel}
        takes={takes}
        presets={presets}
        assets={assets}
        favorites={favorites}
        initialAssetsCursor={initialAssetsCursor}
        initialFavoritesCursor={initialFavoritesCursor}
        catalogPending={catalogPending}
        historyPending={historyPending}
        initialGenerations={initialGenerations}
        initialGenerationsCursor={initialGenerationsCursor}
      />
    </>
  );
}
