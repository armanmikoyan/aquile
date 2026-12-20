"use client";

import { atom, getDefaultStore, useAtomValue, useSetAtom } from "jotai";
import { useCallback } from "react";
import type { MediaItem } from "@/lib/media/types";

/** A like made this session, so every surface agrees before the server responds. */
export type FavoriteOverride = {
  liked: boolean;
  item?: MediaItem;
};

const overridesAtom = atom<ReadonlyMap<string, FavoriteOverride>>(new Map());

/** The likes toggled this session, keyed by asset id. */
export function useFavoriteOverrides(): ReadonlyMap<string, FavoriteOverride> {
  return useAtomValue(overridesAtom);
}

/** Record an optimistic like (or roll it back), so Favorites can show it immediately. */
export function useSetFavoriteOverride(): (assetId: string, override: FavoriteOverride) => void {
  const setOverrides = useSetAtom(overridesAtom);

  return useCallback(
    (assetId: string, override: FavoriteOverride) => {
      setOverrides((current) => {
        const next = new Map(current);

        next.set(assetId, override);

        return next;
      });
    },
    [setOverrides],
  );
}

/** Clear the default store's optimistic likes; tests use this between renders. */
export function resetFavoriteOverrides(): void {
  getDefaultStore().set(overridesAtom, new Map());
}
