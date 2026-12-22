"use client";

import { useSyncExternalStore } from "react";

// Menu sheets follow the workspace split, not the phone typography breakpoint.
const query = "(width < 64rem)";
export const isMobile = () => window.matchMedia?.(query)?.matches ?? false;

function subscribe(change: () => void) {
  const media = window.matchMedia?.(query);
  media?.addEventListener?.("change", change);
  return () => media?.removeEventListener?.("change", change);
}

export function useMobile() {
  return useSyncExternalStore(subscribe, isMobile, () => false);
}
