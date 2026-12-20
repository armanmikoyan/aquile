"use client";

import { useCallback, useSyncExternalStore } from "react";
import { getDefaultStore, useStore } from "jotai";

const MAX_LOADED_IDS = 512;
type Listener = () => void;

function createCache() {
  const loaded = new Set<string>();
  const listeners = new Map<string, Set<Listener>>();

  function notify(id: string) {
    listeners.get(id)?.forEach((listener) => listener());
  }

  return {
    has: (id?: string) => !!id && loaded.has(id),

    mark(id?: string) {
      if (!id || loaded.has(id)) return;

      if (loaded.size >= MAX_LOADED_IDS) {
        const oldest = loaded.values().next().value!;
        loaded.delete(oldest);
        notify(oldest);
      }

      loaded.add(id);
      notify(id);
    },

    subscribe(id: string | undefined, listener: Listener) {
      if (!id) return () => {};

      const group = listeners.get(id) ?? new Set<Listener>();
      listeners.set(id, group);
      group.add(listener);

      return () => {
        group.delete(listener);
        if (!group.size) listeners.delete(id);
      };
    },
  };
}

// Only subscribers for the decoded asset need to update. Keep readiness local
// to the provider so separate requests and test stores never share state.
const stores = new WeakMap<ReturnType<typeof useStore>, ReturnType<typeof createCache>>();

function useMediaCache() {
  const store = useStore();
  let cache = stores.get(store);

  if (!cache) {
    cache = createCache();
    stores.set(store, cache);
  }

  return cache;
}

const serverSnapshot = () => false;

export function useMediaLoaded(id?: string) {
  const cache = useMediaCache();
  const subscribe = useCallback((listener: Listener) => cache.subscribe(id, listener), [cache, id]);

  return useSyncExternalStore(subscribe, () => cache.has(id), serverSnapshot);
}

export function useMarkMediaLoaded() {
  return useMediaCache().mark;
}

export function resetMediaCache() {
  stores.delete(getDefaultStore());
}
