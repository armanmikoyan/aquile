"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import type { MediaFilter } from "@/lib/media/types";

const ExploreKind = createContext<[MediaFilter | null, (kind: MediaFilter) => void] | null>(null);

// Keep selections made in the loading toolbar when the gallery streams in.
export function ExploreKindProvider({ children }: { children: ReactNode }) {
  const value = useSearchParams()?.get("kind");
  const initial: MediaFilter | null = value === "image" || value === "video" ? value : null;
  // Sync URL navigation without remounting the toolbar mid-transition.
  const [previous, setPrevious] = useState(initial);
  const [kind, setKind] = useState<MediaFilter | null>(initial);
  if (previous !== initial) {
    setPrevious(initial);
    setKind(initial);
  }
  return <ExploreKind value={[kind, setKind]}>{children}</ExploreKind>;
}
export function useExploreKind(defaultKind: MediaFilter) {
  const shared = useContext(ExploreKind);
  const local = useState(defaultKind);
  const [kind, setKind] = shared ?? local;
  function select(next: MediaFilter) {
    const url = new URL(window.location.href);
    url.searchParams.set("kind", next);
    window.history.replaceState(null, "", url);
    setKind(next);
  }
  return [kind ?? defaultKind, select] as const;
}
