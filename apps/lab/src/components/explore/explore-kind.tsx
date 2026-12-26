"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import type { MediaFilter } from "@/lib/media/types";

const ExploreKind = createContext<[MediaFilter | null, (kind: MediaFilter) => void] | null>(null);

// Keep selections made in the loading toolbar when the gallery streams in.
export function ExploreKindProvider({ children }: { children: ReactNode }) {
  const selection = useState<MediaFilter | null>(null);
  return <ExploreKind value={selection}>{children}</ExploreKind>;
}
export function useExploreKind(defaultKind: MediaFilter) {
  const shared = useContext(ExploreKind);
  const local = useState(defaultKind);
  const [kind, setKind] = shared ?? local;
  return [kind ?? defaultKind, setKind] as const;
}
