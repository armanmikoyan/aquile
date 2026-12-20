"use client";
import { createContext, useContext, useMemo } from "react";
import { useAtomValue } from "jotai";
import { shellChromeAtom } from "@/components/shell/state";
import { STUDIO_LABELS } from "./constants";
import { Studio } from "./index";
import type { StudioLibrary, StudioRouteProps } from "./types";
import { generationToRender } from "./utils";

const LibraryContext = createContext<StudioLibrary>({});

export const StudioLibraryProvider = LibraryContext.Provider;

export function StudioRoute({ mode, history, cursor, balance }: StudioRouteProps) {
  const { models, takes, presets } = useAtomValue(shellChromeAtom).studio;
  const library = useContext(LibraryContext);

  const generations = useMemo(() => {
    const names = new Map(models.map((model) => [model.id, model.displayName]));
    return history.map((generation) => generationToRender(generation, names.get(generation.modelId) ?? "Generated"));
  }, [models, history]);

  return (
    <>
      <title>{`${STUDIO_LABELS[mode]} — Wildscape.ai`}</title>
      <Studio
        key={mode}
        initialMode={mode}
        models={models}
        takes={takes[mode]}
        presets={presets}
        {...library}
        balance={balance}
        initialGenerations={generations}
        initialGenerationsCursor={cursor}
      />
    </>
  );
}
