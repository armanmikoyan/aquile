"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const preference = "(prefers-reduced-motion: reduce)";
function subscribe(change: () => void) {
  const media = window.matchMedia?.(preference);
  media?.addEventListener?.("change", change);
  return () => media?.removeEventListener?.("change", change);
}

export function useImageGuide(
  duration: number,
  interval: number | "continuous" | { first: number; repeat: number } = 60,
  enabled = true,
  loop = true,
) {
  const stage = useRef<HTMLElement>(null);
  const reduced = useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(preference)?.matches ?? false,
    () => false,
  );
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);

  const finished = !loop && tick >= duration - 1;
  const [selection, setSelection] = useState(0);
  const delay =
    typeof interval === "object" ? (tick === 0 && selection === 0 ? interval.first : interval.repeat) : interval;
  function select(index: number) {
    setTick(index);
    setSelection((value) => value + 1);
  }

  useEffect(() => {
    if (!enabled || finished || paused || reduced || !stage.current) return;
    let visible = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    let animation: number | undefined;
    function stop() {
      clearInterval(timer);
      if (animation !== undefined) cancelAnimationFrame(animation);
    }
    function sync() {
      stop();
      if (visible && !document.hidden) {
        if (delay === "continuous") {
          // Continuous guides count visible milliseconds instead of discrete slides.
          let last = performance.now();
          function advance(now: number) {
            const delta = Math.max(0, now - last);
            last = now;
            setTick((value) => value + delta);
            animation = requestAnimationFrame(advance);
          }
          animation = requestAnimationFrame(advance);
          return;
        }
        timer = setInterval(() => setTick((value) => value + 1), delay);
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
      stop();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [enabled, finished, delay, paused, reduced, selection]);

  return {
    stage,
    paused,
    reduced,
    setPaused,
    select,
    toggle: () => setPaused((value) => !value),
    tick,
    frame: finished ? duration - 1 : ((tick % duration) + duration) % duration,
  };
}
