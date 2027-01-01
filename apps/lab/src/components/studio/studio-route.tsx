"use client";
import { useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  inputsAtom,
  aspectRatioAtom,
  audioAtom,
  durationAtom,
  selectedModelAtom,
  taskAtom,
  resolutionAtom,
  promptAtom,
} from "@/lib/generations/draft";
import { useHydrateAtoms, unwrap } from "jotai/utils";
import { atom, useAtomValue } from "jotai";
import { useSessionUser } from "@/components/auth/hooks";
import { useStudioShell } from "@/components/shell/state";
import { STUDIO_LABELS } from "./constants";
import { Studio } from "./index";
import type { StudioRouteProps } from "./types";
import { generationToRender } from "./utils";

// Only seed a fresh document. In-app navigation must retain unsaved draft edits.
function InitialDraft({ initialSelection }: { initialSelection: NonNullable<StudioRouteProps["initialSelection"]> }) {
  useHydrateAtoms([
    [selectedModelAtom, initialSelection.modelId],
    [taskAtom, initialSelection.task],
    [durationAtom, initialSelection.duration],
    [audioAtom, initialSelection.audio],
    [resolutionAtom, initialSelection.resolution ?? "1080p"],
    [promptAtom, initialSelection.prompt],
    [aspectRatioAtom, "16:9"],
    [inputsAtom, []],
  ]);
  return null;
}

export function StudioRoute({ mode, initialModels, initialSelection, historyPromise }: StudioRouteProps) {
  const { hydrated, studio } = useStudioShell();
  const models = studio?.models ?? initialModels;
  const presets = studio?.presets ?? [];
  const pageAtom = useMemo(() => unwrap(atom(() => historyPromise)), [historyPromise]);
  const history = useAtomValue(pageAtom);
  const page = hydrated ? history : undefined;
  const owner = page?.owner ?? null;
  const router = useRouter();
  const { user, loading } = useSessionUser();
  const account = loading ? owner : (user?.id ?? null);
  const matches = account !== null && account === owner;

  const refreshedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!page || loading) return;
    if (!account || matches) {
      refreshedFor.current = null;
    } else if (refreshedFor.current !== account) {
      refreshedFor.current = account;
      router.refresh();
    }
  }, [account, loading, matches, router, page]);

  const generations = useMemo(() => {
    if (!matches || !page) return [];
    const names = new Map(models.map((model) => [model.id, model.displayName]));
    return page.history.map((generation) =>
      generationToRender(generation, names.get(generation.modelId) ?? "Generated"),
    );
  }, [models, page, matches]);

  return (
    <>
      <title>{`${STUDIO_LABELS[mode]} — Aquile.ai`}</title>
      {!hydrated && initialSelection && <InitialDraft initialSelection={initialSelection} />}
      <Studio
        key={`${mode}:${account}`}
        initialMode={mode}
        models={models}
        takes={studio?.takes[mode]}
        presets={presets}
        catalogPending={!studio}
        historyPending={!page}
        initialGenerations={generations}
        initialGenerationsCursor={matches && page ? page.cursor : null}
      />
    </>
  );
}
