"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";

type NetworkInformation = {
  saveData?: boolean;
  effectiveType?: string;
};

function allowsPrefetch() {
  if (typeof navigator === "undefined") return false;
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  if (!connection) return true;
  if (connection.saveData) return false;
  return connection.effectiveType !== "slow-2g" && connection.effectiveType !== "2g";
}

const recentlyWarmed = new Map<string, number>();
const INTENT_WINDOW_MS = 10_000;

/** Warms a route on intent, but stays off metered or very slow connections. */
export function usePrefetch() {
  const router = useRouter();

  return useCallback(
    (href: string) => {
      if (!allowsPrefetch()) return;
      const now = Date.now();
      if ((recentlyWarmed.get(href) ?? 0) > now) return;
      for (const [route, until] of recentlyWarmed) if (until <= now) recentlyWarmed.delete(route);
      recentlyWarmed.set(href, now + INTENT_WINDOW_MS);
      router.prefetch(href);
    },
    [router],
  );
}

// Let the initial document and hero posters load before warming likely routes.
// Other destinations still load on intent, including account-specific pages.
export function usePrimaryPrefetch(pathname: string) {
  const warm = usePrefetch();

  useEffect(() => {
    if (pathname === "/login" || !allowsPrefetch()) return;

    const routes = ["/", "/explore", "/pricing", "/create/video"].filter((path) => path !== pathname);
    let timer: number;
    let idle: number | undefined;

    function next() {
      if (document.hidden) return;
      const route = routes.shift();
      if (route) warm(route);
      if (routes.length) schedule();
    }

    function schedule() {
      timer = window.setTimeout(() => {
        if (window.requestIdleCallback) idle = window.requestIdleCallback(next);
        else next();
      }, 1000);
    }

    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      window.removeEventListener("load", schedule);
      window.clearTimeout(timer);
      if (idle !== undefined) window.cancelIdleCallback(idle);
    };
  }, [pathname, warm]);
}
