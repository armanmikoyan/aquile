"use client";

import { onSessionVerified } from "@/components/auth/hooks";
import { useEffect } from "react";
import { getGenerationStatuses } from "@/lib/media/client";
import type { StudioRender } from "../types";
import { revalidateUserMedia } from "../actions";
import { generationToRender } from "../utils";
import type { Dispatch, SetStateAction } from "react";

const RENDER_POLL_MS = 2000;
const RENDER_POLL_RETRY_MS = 5000;

export function useGenerationPolling(
  ownerId: string | undefined,
  renders: StudioRender[],
  setRenders: Dispatch<SetStateAction<StudioRender[]>>,
  refreshBalance: () => Promise<void>,
) {
  const pendingKey = renders
    .flatMap((item) =>
      item.generationId && (item.status === "queued" || item.status === "running") ? [item.generationId] : [],
    )
    .toSorted()
    .join(",");
  useEffect(() => {
    if (!pendingKey || !ownerId) return;
    const owner = ownerId;
    let paused = false;
    let attemptedRefresh = false;
    let unsubscribe: (() => void) | undefined;
    const pendingIds = new Set(pendingKey.split(","));
    const started = Date.now();
    let cancelled = false;
    let inFlight = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    function schedule(delay: number) {
      if (!cancelled) timer = setTimeout(() => void poll(), delay);
    }

    async function poll() {
      if (cancelled || inFlight || paused) return;

      if (document.visibilityState === "hidden" || !navigator.onLine) return;

      inFlight = true;

      try {
        const result = await getGenerationStatuses([...pendingIds]);

        if (cancelled) return;
        if (!result.ok && result.status === 401) {
          paused = true;
          // Repeated rejection waits for an independent auth event, so an
          // invalid session cannot create a refresh/poll loop.
          unsubscribe = onSessionVerified(
            owner,
            () => {
              paused = false;
              schedule(0);
            },
            !attemptedRefresh,
          );
          attemptedRefresh = true;
          return;
        }

        if (!result.ok && result.status !== 404) {
          schedule(RENDER_POLL_RETRY_MS);
          return;
        }

        attemptedRefresh = false;
        const generations = result.ok ? result.generations : [];
        const byId = new Map(generations.map((generation) => [generation.id, generation]));
        setRenders((current) => {
          let changed = false;
          const next = current.flatMap((item) => {
            if (
              !item.generationId ||
              !pendingIds.has(item.generationId) ||
              (item.status !== "queued" && item.status !== "running")
            )
              return [item];
            const generation = byId.get(item.generationId);
            if (generation?.status === item.status) return [item];
            changed = true;
            // The batch is authoritative: deleted and no-longer-visible IDs are omitted.
            if (!generation) return [];
            if (!("settings" in generation)) return [{ ...item, status: generation.status }];
            const render = generationToRender(generation, item.modelName);
            return render.status === "succeeded" && !render.output ? [] : [render];
          });
          return changed ? next : current;
        });
        const pending = generations.filter((row) => row.status === "queued" || row.status === "running");
        if (pending.length !== pendingIds.size) {
          if (result.ok) void refreshBalance();
          if (generations.some((row) => row.status === "succeeded")) void revalidateUserMedia();
          // The updated ID set starts the next poll.
          return;
        }
        const elapsed = Date.now() - started;
        schedule(elapsed > 120000 ? 10000 : elapsed > 30000 ? 5000 : RENDER_POLL_MS);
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
      unsubscribe?.();
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }, [ownerId, pendingKey, setRenders, refreshBalance]);
}
