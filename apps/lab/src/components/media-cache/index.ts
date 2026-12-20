"use client";

import { useCallback, useMemo } from "react";
import { atom, getDefaultStore, useAtomValue, useSetAtom } from "jotai";

/** Assets whose media has decoded once this session, keyed by asset id. */
const loadedIdsAtom = atom<ReadonlySet<string>>(new Set<string>());

const MAX_LOADED_IDS = 512;
const markLoadedAtom = atom(null, (get, set, id: string) => {
  if (!id) return;

  const current = get(loadedIdsAtom);
  if (current.has(id)) return;

  const next = new Set(current);
  if (next.size >= MAX_LOADED_IDS) next.delete(next.values().next().value ?? "");
  next.add(id);
  set(loadedIdsAtom, next);
});

/** Whether an asset's media is already decoded, so a remount can skip its skeleton. */
export function useMediaLoaded(id?: string): boolean {
  const loaded = useMemo(() => atom((get) => Boolean(id && get(loadedIdsAtom).has(id))), [id]);
  return useAtomValue(loaded);
}

/** Clear the default store's readiness; tests use this between renders. */
export function resetMediaCache(): void {
  getDefaultStore().set(loadedIdsAtom, new Set<string>());
}

/** Remember an asset's media as decoded until evicted. */
export function useMarkMediaLoaded(): (id?: string) => void {
  const mark = useSetAtom(markLoadedAtom);

  return useCallback(
    (id?: string) => {
      if (id) mark(id);
    },
    [mark],
  );
}
