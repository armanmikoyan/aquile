"use client";

import { ClockIcon as Clock } from "@phosphor-icons/react/ssr";
import { STUDIO_COPY } from "./constants";
import { StudioDurationMenu } from "./studio-duration-menu";
import { StudioField } from "./studio-field";
import type { StudioScopedProps } from "./types";

export function StudioDurationField({ studio }: StudioScopedProps<"duration" | "durationOptions" | "setDuration">) {
  if (studio.durationOptions.length === 0) return null;

  return (
    <StudioField label={STUDIO_COPY.controls.duration} icon={<Clock weight="bold" className="size-3.5" />}>
      <StudioDurationMenu
        menuLabel
        className="mt-2 w-full bg-surface-inset font-normal hover:bg-surface-hover"
        options={studio.durationOptions}
        value={studio.duration}
        onValueChange={studio.setDuration}
        label={STUDIO_COPY.controls.duration}
      />
    </StudioField>
  );
}
