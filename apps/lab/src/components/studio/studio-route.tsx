"use client";
import { useLayoutEffect, useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  inputsAtom,
  attachmentAtom,
  aspectRatioAtom,
  consentAtom,
  audioAtom,
  durationAtom,
  selectedModelAtom,
  taskAtom,
  resolutionAtom,
  promptAtom,
} from "@/lib/generations/draft";
import { useHydrateAtoms, unwrap } from "jotai/utils";
import { previewTabAtom } from "./state";
import { useStore, atom, useAtomValue } from "jotai";
import { useSessionUser } from "@/components/auth/hooks";
import { useStudioShell } from "@/components/shell/state";
import { STUDIO_LABELS } from "./constants";
import { Studio } from "./index";
import type { StudioRouteProps } from "./types";
import { generationToRender } from "./utils";

// Only seed a fresh document. In-app navigation must retain unsaved draft edits.
function InitialDraft({
  initialSelection,
  recreation,
}: {
  recreation: StudioRouteProps["recreation"];
  initialSelection: NonNullable<StudioRouteProps["initialSelection"]>;
}) {
  useHydrateAtoms([
    [selectedModelAtom, initialSelection.modelId],
    [taskAtom, initialSelection.task],
    [durationAtom, initialSelection.duration],
    [audioAtom, initialSelection.audio],
    [resolutionAtom, initialSelection.resolution ?? "1080p"],
    [promptAtom, initialSelection.prompt],
    [aspectRatioAtom, recreation?.aspect ?? "16:9"],
    [inputsAtom, recreation?.inputs ?? []],
  ]);
  return null;
}

function RestoreDraft({ draft }: { draft: NonNullable<StudioRouteProps["recreation"]> }) {
  const store = useStore();
  const applied = useRef(false);
  const [dismissed, setDismissed] = useState(false);
  useLayoutEffect(() => {
    if (applied.current) return;
    applied.current = true;
    store.set(selectedModelAtom, draft.modelId);
    store.set(taskAtom, draft.task);
    store.set(promptAtom, draft.prompt);
    store.set(aspectRatioAtom, draft.aspect);
    store.set(resolutionAtom, draft.resolution);
    store.set(audioAtom, draft.audio);
    store.set(durationAtom, draft.duration);
    store.set(attachmentAtom, null);
    store.set(inputsAtom, draft.inputs);
    store.set(consentAtom, false);
    store.set(previewTabAtom, "guide");
  }, [draft, store]);
  if (!draft.warning || dismissed) return null;
  return (
    <div
      role="status"
      className="fixed bottom-28 inset-x-4 z-40 mx-auto flex max-w-md items-center gap-3 rounded-lg bg-surface-raised p-3 text-xs shadow-overlay"
    >
      {draft.warning}
      <button type="button" className="text-brand" onClick={() => setDismissed(true)}>
        Dismiss
      </button>
    </div>
  );
}
export function StudioRoute({
  recreationPreset,
  recreation,
  mode,
  initialModels,
  initialSelection,
  historyPromise,
}: StudioRouteProps) {
  const { hydrated, studio } = useStudioShell();
  const models = studio?.models ?? initialModels;
  const presets = useMemo(() => {
    const items = studio?.presets ?? [];
    return recreationPreset && !items.some((item) => item.id === recreationPreset.id)
      ? [recreationPreset, ...items]
      : items;
  }, [studio?.presets, recreationPreset]);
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
      {!hydrated && initialSelection && <InitialDraft recreation={recreation} initialSelection={initialSelection} />}
      {recreation && <RestoreDraft key={recreation.key} draft={recreation} />}
      <Studio
        key={`${mode}:${account}:${recreation?.key ?? ""}`}
        sceneId={recreation?.sceneId}
        openControls={!!recreation}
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
