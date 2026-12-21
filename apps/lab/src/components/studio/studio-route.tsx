"use client";
import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAtomValue } from "jotai";
import { useSessionUser } from "@/components/auth/hooks";
import { shellChromeAtom } from "@/components/shell/state";
import { STUDIO_LABELS } from "./constants";
import { Studio } from "./index";
import type { StudioRouteProps } from "./types";
import { generationToRender } from "./utils";

export function StudioRoute({ mode, owner, history, cursor }: StudioRouteProps) {
  const { models, takes, presets } = useAtomValue(shellChromeAtom).studio;
  const router = useRouter();
  const { user, loading } = useSessionUser();
  const account = loading ? owner : (user?.id ?? null);
  const matches = account !== null && account === owner;

  useEffect(() => {
    if (!loading && account && !matches) router.refresh();
  }, [account, loading, matches, router]);

  const generations = useMemo(() => {
    if (!matches) return [];
    const names = new Map(models.map((model) => [model.id, model.displayName]));
    return history.map((generation) => generationToRender(generation, names.get(generation.modelId) ?? "Generated"));
  }, [models, history, matches]);

  return (
    <>
      <title>{`${STUDIO_LABELS[mode]} — Wildscape.ai`}</title>
      <Studio
        key={`${mode}:${account}`}
        initialMode={mode}
        models={models}
        takes={takes[mode]}
        presets={presets}
        initialGenerations={generations}
        initialGenerationsCursor={matches ? cursor : null}
      />
    </>
  );
}
