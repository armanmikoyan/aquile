import { useEffect, useState } from "react";

// Keep selections intact if a model goes offline. The engine always checks
// again before reserving funds, even when this advisory request fails.
export function useModelAvailability(slug: string) {
  const [active, setActive] = useState<Set<string> | null>();
  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function refresh() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const response = await fetch("/api/models/availability", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Availability check failed");
        const { slugs } = await response.json();
        if (!Array.isArray(slugs) || !slugs.every((s) => typeof s === "string"))
          throw new Error("Invalid availability");
        if (!controller.signal.aborted) setActive(new Set(slugs));
      } catch {
        if (!controller.signal.aborted) setActive((previous) => previous ?? null);
      } finally {
        busy = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return { checking: active === undefined, unavailable: !!active && !active.has(slug) };
}
