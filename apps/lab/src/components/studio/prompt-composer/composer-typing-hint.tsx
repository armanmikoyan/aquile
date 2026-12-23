"use client";

import { useReducedMotion } from "motion/react";
import type { GenerationMode } from "@/lib/catalog/types";
import { PROMPT_IDEAS } from "./constants";
import { useOnScreen, useTypingCycle } from "./hooks";

/**
 * Owns the typing cycle so each tick re-renders this hint, not the composer
 * form around it. Reduced motion gets one static idea; an off-screen hint or
 * hidden tab freezes it.
 */
export function ComposerTypingHint({ mode }: { mode: GenerationMode }) {
  const reduceMotion = useReducedMotion();
  const { ref, onScreen } = useOnScreen<HTMLSpanElement>();
  const text = useTypingCycle(PROMPT_IDEAS[mode], { enabled: !reduceMotion, paused: !onScreen });

  return (
    <span
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-x-3 top-2 @max-lg:top-1 line-clamp-1 lg:line-clamp-2 peer-focus:hidden peer-not-placeholder-shown:hidden [@media(height<23rem)]:line-clamp-1 text-base lg:text-xs leading-relaxed text-muted-foreground/80"
    >
      <span className="hidden motion-reduce:inline">{PROMPT_IDEAS[mode][0]}</span>
      <span className="motion-reduce:hidden">
        {text}
        <span className="ml-0.5 inline-block h-[1.05em] w-px translate-y-[0.12em] bg-muted-foreground/60 motion-safe:animate-pulse" />
      </span>
    </span>
  );
}
