"use client";

import { useFavoriteOverrides } from "./optimistic";
import { useCallback, useEffect, useMemo, useState } from "react";

/** Explore can paint its public gallery before the user's hearts arrive. */
export function useFavoriteIds(initial: readonly string[] | Promise<string[]>) {
  const overrides = useFavoriteOverrides();
  const [resolved, setResolved] = useState<readonly string[]>([]);
  const [changes, setChanges] = useState(() => new Map<string, boolean>());

  useEffect(() => {
    if (Array.isArray(initial)) return;
    let active = true;
    async function load() {
      const ids = await Promise.resolve(initial).catch(() => []);
      if (active) setResolved(ids);
    }
    void load();
    return () => {
      active = false;
    };
  }, [initial]);

  const liked = useMemo(() => {
    const ids = new Set<string>(Array.isArray(initial) ? initial : resolved);
    for (const [id, favorite] of changes) {
      if (favorite) ids.add(id);
      else ids.delete(id);
    }
    for (const [id, override] of overrides) {
      if (override.liked) ids.add(id);
      else ids.delete(id);
    }
    return ids;
  }, [initial, resolved, changes, overrides]);

  // A delayed server response must never undo a click made during loading.
  const setFavorite = useCallback((assetId: string, favorite: boolean) => {
    setChanges((current) => new Map(current).set(assetId, favorite));
  }, []);

  return { liked, setFavorite };
}
