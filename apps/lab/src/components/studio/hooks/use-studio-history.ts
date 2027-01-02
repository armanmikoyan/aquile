"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMarkAssetRemoved, useRemovedAssetIds } from "@/components/media-viewer/removed";
import { getGenerations } from "@/lib/media/client";
import type { StudioRender } from "../types";
import type { GenerationMode, ModelOption } from "@/lib/catalog/types";
import { deleteGeneration } from "../actions";
import { generationToRender, mergeRenders } from "../utils";

export function useStudioHistory(
  initialMode: GenerationMode,
  activeModels: ModelOption[],
  initialGenerations: StudioRender[],
  initialGenerationsCursor: string | null,
) {
  const [history, setRenders] = useState(() => mergeRenders(initialGenerations));
  const removed = useRemovedAssetIds();
  const markRemoved = useMarkAssetRemoved();
  const renders = useMemo(
    () => history.filter((row) => !row.output || !removed.has(row.output.id)),
    [history, removed],
  );
  const [activeRenderId, setActiveRenderId] = useState("");
  const [historyCursor, setHistoryCursor] = useState(initialGenerationsCursor);
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");
  const rendersRef = useRef(renders);
  const requested = useRef<string | null>(null);
  const previousPage = useRef({ rows: initialGenerations, cursor: initialGenerationsCursor });

  useEffect(() => {
    const previous = previousPage.current;
    if (previous.rows === initialGenerations && previous.cursor === initialGenerationsCursor) return;
    // Replace the refreshed page, but retain older pages and local submissions.
    // Active rows stay under the status poll until their final outcome is known.
    const replaced = new Set(
      previous.rows.filter((row) => row.status === "succeeded" || row.status === "failed").map((row) => row.id),
    );
    previousPage.current = { rows: initialGenerations, cursor: initialGenerationsCursor };
    setRenders((current) =>
      mergeRenders(
        current.filter((row) => !replaced.has(row.id)),
        initialGenerations,
      ),
    );
    if (previous.cursor !== initialGenerationsCursor) {
      requested.current = null;
      setStatus("idle");
      setHistoryCursor(initialGenerationsCursor);
    }
  }, [initialGenerations, initialGenerationsCursor]);

  useEffect(() => {
    rendersRef.current = renders;
  }, [renders]);

  const removeRender = useCallback(
    async (id: string) => {
      const target = rendersRef.current.find((item) => item.id === id);
      const finished = target?.status === "succeeded" || target?.status === "failed";

      if (!target?.generationId || !finished) return;
      try {
        const result = await deleteGeneration(target.generationId);
        if (!result.ok) return;
      } catch {
        return;
      }

      if (target.output) markRemoved(target.output.id);
      setRenders((current) => current.filter((item) => item.id !== id));
      setActiveRenderId((current) => (current === id ? "" : current));
    },
    [markRemoved],
  );

  const loadMore = useCallback(async () => {
    const cursor = historyCursor;
    if (!cursor || requested.current === cursor) return;
    requested.current = cursor;
    setStatus("loading");

    try {
      const result = await getGenerations(initialMode, cursor);
      if (requested.current !== cursor) return;
      if (!result.ok) {
        setStatus("failed");
        return;
      }

      const modelNames = new Map(activeModels.map((model) => [model.id, model.displayName]));
      const page = result.generations.map((generation) =>
        generationToRender(generation, modelNames.get(generation.modelId) ?? "Generated"),
      );

      setRenders((current) => mergeRenders(current, page));
      setHistoryCursor(result.nextCursor === cursor ? null : result.nextCursor);
      setStatus("idle");
    } catch {
      if (requested.current === cursor) setStatus("failed");
    }
  }, [activeModels, historyCursor, initialMode]);

  function retry() {
    requested.current = null;
    return loadMore();
  }

  return {
    renders,
    setRenders,
    activeRenderId,
    setActiveRenderId,
    historyPage: {
      cursor: historyCursor,
      loading: status === "loading",
      retry: status === "failed" ? retry : null,
      loadMore,
    },
    removeRender,
  };
}
