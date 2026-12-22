"use client";

import { STUDIO_COPY } from "./constants";
import { StudioHeader } from "./studio-header";
import type { StudioProps } from "./types";

export function StudioUnavailable({ initialMode }: StudioProps) {
  return (
    <div className="flex min-h-[calc(100dvh-3rem-var(--consent-height,0px))] flex-col lg:h-[calc(100dvh-3rem-var(--consent-height,0px))] lg:min-h-144 lg:overflow-hidden">
      <StudioHeader mode={initialMode} />
      <div role="status" className="flex flex-1 flex-col items-center justify-center gap-1.5 p-6 text-center">
        <p className="text-sm font-medium text-foreground">{STUDIO_COPY.unavailable.title}</p>
        <p className="max-w-80 text-xs text-muted-foreground">{STUDIO_COPY.unavailable.body}</p>
      </div>
    </div>
  );
}
