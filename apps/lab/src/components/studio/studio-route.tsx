"use client";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { unwrap } from "jotai/utils";
import { atom, useAtomValue } from "jotai";
import { useSessionUser } from "@/components/auth/hooks";
import { shellChromeAtom } from "@/components/shell/state";
import { STUDIO_LABELS } from "./constants";
import { Studio } from "./index";
import type { StudioRouteProps } from "./types";
import { generationToRender } from "./utils";

const subscribe = () => () => {};
const chromeAtom = unwrap(shellChromeAtom);
export function StudioRoute({ mode, initialModels, historyPromise }: StudioRouteProps) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const chrome = useAtomValue(chromeAtom);
  const studio = hydrated ? chrome?.studio : undefined;
  const models = studio?.models ?? initialModels;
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
      <title>{`${STUDIO_LABELS[mode]} — Wildscape.ai`}</title>
      <Studio
        key={`${mode}:${account}`}
        initialMode={mode}
        models={models}
        takes={studio?.takes[mode]}
        presets={studio?.presets}
        catalogPending={!studio}
        historyPending={!page}
        initialGenerations={generations}
        initialGenerationsCursor={matches && page ? page.cursor : null}
      />
    </>
  );
}
