"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export function useImageGuide(duration: number) {
  const stage = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (paused || reduced || !stage.current) return;
    let visible = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    function sync() {
      clearInterval(timer);
      if (visible && !document.hidden) {
        timer = setInterval(() => setTick((value) => (value + 1) % duration), 60);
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
  }, [duration, paused, reduced]);

  return { stage, paused, reduced, toggle: () => setPaused((value) => !value), frame: reduced ? duration - 30 : tick };
}
