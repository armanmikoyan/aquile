"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "cn";
import { INSTANT_TRANSITION, TAB_SPRING } from "@/motion/constants";
import type { MovingTabIndicatorProps } from "./types";

export { useMovingTabIndicator } from "./use-moving-tab-indicator";

export function MovingTabIndicator({ rect, className }: MovingTabIndicatorProps) {
  const reduceMotion = useReducedMotion();
  if (!rect) return null;

  return (
    <motion.span
      aria-hidden
      data-slot="tab-indicator"
      initial={false}
      animate={{ x: rect.x, width: rect.width }}
      transition={reduceMotion ? INSTANT_TRANSITION : TAB_SPRING}
      className={cn(
        "pointer-events-none absolute inset-y-1 left-0 rounded-lg bg-surface-hover backdrop-blur-lg",
        className,
      )}
    />
  );
}
