"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getGenerations } from "@/lib/media/client";
import type { StudioRender } from "../types";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";
import { deleteGeneration } from "../actions";
import { generationToRender, mergeRenders } from "../utils";

const RENDERS_STORAGE_PREFIX = "studio:renders:v3";
type StoredRenders = {
  renders: StudioRender[];
  activeRenderId: string;
};

function readStoredRenders(key: string): StoredRenders | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(key);

    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<StoredRenders>;
    const renders = Array.isArray(parsed.renders)
      ? parsed.renders.filter((item): item is StudioRender =>
          Boolean(item && typeof item.id === "string" && item.status !== "submitting"),
        )
      : [];

    return {
      renders,
      activeRenderId: typeof parsed.activeRenderId === "string" ? parsed.activeRenderId : "",
    };
  } catch {
    return null;
  }
}

export function useStudioHistory(
  initialMode: GenerationMode,
  activeModels: ModelOption[],
  initialGenerations: StudioRender[],
  initialGenerationsCursor: string | null,
) {
  const [renders, setRenders] = useState<StudioRender[]>(initialGenerations);
  const [activeRenderId, setActiveRenderId] = useState("");
  const [historyCursor, setHistoryCursor] = useState(initialGenerationsCursor);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const initialGenerationsRef = useRef(initialGenerations);
  const rendersRef = useRef(renders);
  const historyCursorRef = useRef(initialGenerationsCursor);
  const loadingHistoryRef = useRef(false);
  const storageKey = `${RENDERS_STORAGE_PREFIX}:${initialMode}`;
  const skipPersist = useRef(true);
  const skipInitialData = useRef(true);

  useEffect(() => {
    if (skipInitialData.current) {
      skipInitialData.current = false;
      return;
    }

    if (!initialGenerations.length && !initialGenerationsCursor) return;

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;

      initialGenerationsRef.current = mergeRenders(initialGenerationsRef.current, initialGenerations);
      setRenders((current) => mergeRenders(current, initialGenerations));
      historyCursorRef.current = initialGenerationsCursor;
      setHistoryCursor(initialGenerationsCursor);
    });

    return () => {
      cancelled = true;
    };
  }, [initialGenerations, initialGenerationsCursor]);

  useEffect(() => {
    const stored = readStoredRenders(storageKey);

    if (!stored) return;

    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;

      const known = new Set(initialGenerationsRef.current.map((render) => render.id));
      const storedRenders = stored.renders.filter((render) => render.status !== "succeeded" || known.has(render.id));
      const restored = mergeRenders(initialGenerationsRef.current, storedRenders);

      setRenders(restored);
      setActiveRenderId(stored.activeRenderId || restored[0]?.id || "");
    });

    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  useEffect(() => {
    if (skipPersist.current) {
      skipPersist.current = false;
      return;
    }

    if (typeof window === "undefined") return;

    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify({ renders, activeRenderId }));
    } catch {
      // Storage can be unavailable in private mode or full; renders still work in memory.
    }
  }, [renders, activeRenderId, storageKey]);

  useEffect(() => {
    rendersRef.current = renders;
  }, [renders]);

  const removeRender = useCallback(async (id: string) => {
    const target = rendersRef.current.find((item) => item.id === id);
    const finished = target?.status === "succeeded" || target?.status === "failed";

    if (target?.generationId && finished) {
      const result = await deleteGeneration(target.generationId);

      if (!result.ok) return;
    }

    setRenders((current) => current.filter((item) => item.id !== id));
    setActiveRenderId((current) => (current === id ? "" : current));
  }, []);

  const loadMoreGenerations = useCallback(async () => {
    const cursor = historyCursorRef.current;

    if (!cursor || loadingHistoryRef.current) return;

    loadingHistoryRef.current = true;
    setLoadingHistory(true);

    try {
      const result = await getGenerations(initialMode, cursor);

      if (!result.ok) {
        historyCursorRef.current = null;
        setHistoryCursor(null);
        return;
      }

      const modelNames = new Map(activeModels.map((model) => [model.id, model.displayName]));
      const page = result.generations.map((generation) =>
        generationToRender(generation, modelNames.get(generation.modelId) ?? "Generated"),
      );

      setRenders((current) => mergeRenders(current, page));
      historyCursorRef.current = result.nextCursor;
      setHistoryCursor(result.nextCursor);
    } catch {
      historyCursorRef.current = null;
      setHistoryCursor(null);
    } finally {
      loadingHistoryRef.current = false;
      setLoadingHistory(false);
    }
  }, [activeModels, initialMode]);

  return {
    renders,
    setRenders,
    activeRenderId,
    setActiveRenderId,
    historyCursor,
    loadingHistory,
    removeRender,
    loadMoreGenerations,
  };
}
