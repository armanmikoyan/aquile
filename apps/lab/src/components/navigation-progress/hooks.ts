"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  FADE_MS,
  HOLD_MS,
  MAX_PROGRESS_MS,
  NAVIGATION_SETTLED_EVENT,
  NAVIGATION_START_EVENT,
  RAMP_PROGRESS,
  SHOW_DELAY_MS,
  TRICKLE_MS,
  nextProgress,
} from "./constants";

export function useNavigationProgress() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const settle = useRef<() => void>(null);

  useEffect(() => {
    let phase: "idle" | "waiting" | "visible" = "idle";
    let transition: number;
    let deadline: number;
    let trickle: number;

    function cancelTimers() {
      window.clearTimeout(transition);
      window.clearTimeout(deadline);
      window.clearInterval(trickle);
    }

    function finish() {
      if (phase === "idle") return;

      cancelTimers();
      if (phase === "visible") {
        setProgress(100);
        transition = window.setTimeout(() => {
          setVisible(false);
          transition = window.setTimeout(() => setProgress(0), FADE_MS);
        }, HOLD_MS + FADE_MS);
      }
      phase = "idle";
    }

    function start() {
      if (phase !== "idle") return;

      // A second click can interrupt the previous bar's fade.
      cancelTimers();
      setVisible(false);
      setProgress(0);
      phase = "waiting";

      transition = window.setTimeout(() => {
        phase = "visible";
        setVisible(true);
        setProgress(RAMP_PROGRESS);
        trickle = window.setInterval(() => setProgress(nextProgress), TRICKLE_MS);
      }, SHOW_DELAY_MS);
      deadline = window.setTimeout(finish, MAX_PROGRESS_MS);
    }

    settle.current = finish;
    window.addEventListener(NAVIGATION_START_EVENT, start);
    window.addEventListener(NAVIGATION_SETTLED_EVENT, finish);
    window.addEventListener("pageshow", finish);

    return () => {
      cancelTimers();
      window.removeEventListener(NAVIGATION_START_EVENT, start);
      window.removeEventListener(NAVIGATION_SETTLED_EVENT, finish);
      window.removeEventListener("pageshow", finish);
    };
  }, []);

  useEffect(() => {
    settle.current?.();

    function onPopState() {
      if (window.location.pathname !== pathname) window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
    }

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [pathname]);

  return { visible, progress };
}
