"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { mountTide } from "./tide";
import { STUDIO_COPY } from "./constants";
import type { StudioScopedProps } from "./types";

export function StudioGenerating({ studio }: StudioScopedProps<"activeRender" | "mode">) {
  const render = studio.activeRender;
  const mode = studio.mode;
  const status = render?.status ?? "submitting";
  const reduceMotion = useReducedMotion() ?? false;
  const canvas = useRef<HTMLCanvasElement>(null);
  const power = useRef(1);
  useEffect(() => {
    power.current = status === "queued" ? 0.38 : status === "submitting" ? 0.52 : 1;
  }, [status]);
  useEffect(() => {
    if (canvas.current && !reduceMotion) return mountTide(canvas.current, () => power.current);
  }, [reduceMotion]);
  const title =
    status === "submitting" ? STUDIO_COPY.preview.generating.submitting : STUDIO_COPY.preview.generating[mode];

  return (
    <div aria-live="polite" className="relative mx-auto aspect-[4/3] w-full overflow-hidden xl:aspect-auto xl:h-full">
      <canvas
        aria-hidden="true"
        ref={canvas}
        className="absolute inset-0 size-full bg-[url(/studio/tide.webp)] bg-cover bg-center"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 2%, black 20% 80%, transparent 98%), linear-gradient(to bottom, transparent 2%, black 17% 55%, rgba(0,0,0,.24) 78%, transparent 98%)",
          maskComposite: "intersect",
        }}
      />
      <div className="absolute inset-0 flex flex-col justify-end p-[5%]">
        {status === "queued" && (
          <p className="mb-1 text-base font-bold text-brand">{STUDIO_COPY.preview.generating.queued}</p>
        )}
        <p className="card-title studio-render-title">{title}</p>
        <p className="mt-1.5 max-w-sm text-sm text-foreground/85">{STUDIO_COPY.preview.generating.body}</p>
      </div>
    </div>
  );
}
