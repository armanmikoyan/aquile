"use client";

import { motion, useReducedMotion } from "motion/react";
import { SparkleIcon as Sparkle } from "@phosphor-icons/react/ssr";
import { STUDIO_COPY } from "./constants";
import type { StudioScopedProps } from "./types";

export function StudioGenerating({ studio }: StudioScopedProps<"activeRender" | "mode">) {
  const render = studio.activeRender;
  const mode = studio.mode;
  const status = render?.status ?? "submitting";
  const reduceMotion = useReducedMotion() ?? false;
  const animate = !reduceMotion;
  const title =
    status === "submitting" ? STUDIO_COPY.preview.generating.submitting : STUDIO_COPY.preview.generating[mode];

  return (
    <div
      aria-live="polite"
      className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-lg bg-surface shadow-[0_1.875rem_6.25rem_-2.5rem_rgba(0,0,0,0.9)] xl:aspect-auto xl:h-full"
    >
      <div className="relative flex size-full flex-col items-center justify-center px-6 text-center">
        <motion.span
          className="grid size-12 place-items-center rounded-full bg-surface-inset"
          animate={animate ? { scale: [1, 1.06, 1], rotate: [0, 5, -5, 0] } : undefined}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
        >
          <Sparkle weight="fill" className="size-5 text-foreground/90" />
        </motion.span>

        <motion.p
          className="mt-4 text-xs font-medium text-foreground/90"
          animate={animate ? { opacity: [0.55, 1, 0.55] } : undefined}
          transition={{ duration: 2.8, repeat: Infinity, ease: "linear" }}
        >
          {title}
        </motion.p>

        <p className="mt-1.5 max-w-sm text-2xs leading-relaxed text-muted-foreground">
          {STUDIO_COPY.preview.generating.body}
        </p>
      </div>
    </div>
  );
}
