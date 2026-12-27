"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const preference = "(prefers-reduced-motion: reduce)";
function subscribe(change: () => void) {
  const media = window.matchMedia?.(preference);
  media?.addEventListener?.("change", change);
  return () => media?.removeEventListener?.("change", change);
}

export function useImageGuide(duration: number, interval = 60, enabled = true) {
  const stage = useRef<HTMLElement>(null);
  const reduced = useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(preference)?.matches ?? false,
    () => false,
  );
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);

  const [selection, setSelection] = useState(0);
  function select(index: number) {
    setTick(index);
    setSelection((value) => value + 1);
  }

  useEffect(() => {
    if (!enabled || paused || reduced || !stage.current) return;
    let visible = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    function sync() {
      clearInterval(timer);
      if (visible && !document.hidden) {
        timer = setInterval(() => setTick((value) => value + 1), interval);
      }
    }
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            sync();
          });
    observer?.observe(stage.current);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      clearInterval(timer);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [enabled, interval, paused, reduced, selection]);

  return {
    stage,
    paused,
    reduced,
    setPaused,
    select,
    toggle: () => setPaused((value) => !value),
    tick,
    frame: ((tick % duration) + duration) % duration,
  };
}
