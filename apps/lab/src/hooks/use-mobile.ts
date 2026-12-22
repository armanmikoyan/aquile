"use client";

import { useSyncExternalStore } from "react";

const query = "(width < 48rem)";
export const isMobile = () => window.matchMedia?.(query)?.matches ?? false;

function subscribe(change: () => void) {
  const media = window.matchMedia?.(query);
  media?.addEventListener?.("change", change);
  return () => media?.removeEventListener?.("change", change);
}

export function useMobile() {
  return useSyncExternalStore(subscribe, isMobile, () => false);
}
