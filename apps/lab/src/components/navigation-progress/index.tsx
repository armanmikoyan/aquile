"use client";

import type { CSSProperties } from "react";
import { useNavigationProgress } from "./hooks";

/* Kept inline so the bar can never go invisible if a stylesheet chunk is stale. */
const FILL: CSSProperties = {
  backgroundColor: "var(--color-brand)",
  boxShadow: "0 0 10px color-mix(in oklab, var(--color-brand) 65%, transparent)",
};

export function NavigationProgress() {
  const { visible, progress } = useNavigationProgress();

  return (
    <div
      aria-hidden="true"
      data-navigation-progress
      className={`pointer-events-none fixed inset-x-0 top-0 z-200 h-[1.5px] transition-opacity duration-150 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        className="h-full origin-left transition-transform duration-200 ease-linear will-change-transform"
        style={{ ...FILL, transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}
