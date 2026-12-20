"use client";

import { microsToUSD } from "@/lib/billing/money";
import { useEffect, useRef } from "react";
import { getGenerationStatuses } from "@/lib/media/client";
import type { StudioRender } from "../types";
import type { EngineGenerationView } from "@/lib/generations/types";
import { revalidateUserMedia } from "../actions";
import { outputItem } from "../utils";
import type { Dispatch, SetStateAction } from "react";

const RENDER_POLL_MS = 2000;
const RENDER_POLL_RETRY_MS = 5000;

export function useGenerationPolling(renders: StudioRender[], setRenders: Dispatch<SetStateAction<StudioRender[]>>) {
  const settledGenerationIds = useRef(new Set<string>());
  const pendingKey = renders
    .flatMap((item) =>
      item.generationId && (item.status === "queued" || item.status === "running") ? [item.generationId] : [],
    )
    .toSorted()
    .join(",");
  useEffect(() => {
    if (!pendingKey) return;
    const pendingIds = new Set(pendingKey.split(","));
    let cancelled = false;
    let inFlight = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    function schedule(delay: number) {
      if (!cancelled) timer = setTimeout(() => void poll(), delay);
    }

    async function poll() {
      if (cancelled || inFlight) return;

      if (document.visibilityState === "hidden" || !navigator.onLine) return;

      inFlight = true;

      try {
        const result = await getGenerationStatuses([...pendingIds]);

        if (cancelled) return;
        if (!result.ok) {
          schedule(RENDER_POLL_RETRY_MS);
          return;
        }

        function apply(generations: EngineGenerationView[]) {
          if (generations.length === 0) return;

          const byId = new Map(generations.map((generation) => [generation.id, generation]));
          const completed = generations.filter(
            (generation) =>
              pendingIds.has(generation.id) &&
              generation.status === "succeeded" &&
              generation.output !== null &&
              !settledGenerationIds.current.has(generation.id),
          );

          for (const generation of completed) settledGenerationIds.current.add(generation.id);

          setRenders((current) => {
            let changed = false;
            const next = current.map((item) => {
              const generation = item.generationId ? byId.get(item.generationId) : undefined;

              if (!generation) return item;

              const output = generation.output
                ? outputItem(generation.output, generation.prompt ?? item.prompt, item.modelName)
                : item.output;
              const unchanged =
                item.status === generation.status &&
                item.failureCode === generation.failureCode &&
                item.output?.src === output?.src;

              if (unchanged) return item;

              changed = true;

              return {
                ...item,
                status: generation.status,
                price: microsToUSD(generation.priceMicros),
                output,
                failureCode: generation.failureCode,
              };
            });

            return changed ? next : current;
          });

          if (!cancelled && completed.length > 0) void revalidateUserMedia();
        }

        apply(result.generations);

        schedule(RENDER_POLL_MS);
      } catch {
        schedule(RENDER_POLL_RETRY_MS);
      } finally {
        inFlight = false;
      }
    }

    function wake() {
      if (cancelled || document.visibilityState !== "visible") return;
      if (timer) clearTimeout(timer);
      timer = null;
      void poll();
    }

    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    void poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }, [pendingKey, setRenders]);
}
