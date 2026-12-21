"use client";

import { CropIcon as Crop } from "@phosphor-icons/react/ssr";
import { STUDIO_COPY } from "./constants";
import { StudioSelectField } from "./studio-select-field";
import type { StudioScopedProps } from "./types";

export function StudioAspectField({ studio }: StudioScopedProps<"aspect" | "aspectOptions" | "setAspect">) {
  return (
    <StudioSelectField
      label={STUDIO_COPY.controls.aspectRatio}
      icon={<Crop weight="bold" className="size-3.5" />}
      value={studio.aspect}
      options={studio.aspectOptions.map((ratio) => ({
        value: ratio.value,
        label: ratio.value,
        icon: (
          <span
            className="block shrink-0 rounded-xs border border-current"
            style={{ width: ratio.width, height: ratio.height }}
          />
        ),
        hint: ratio.label,
      }))}
      onChange={studio.setAspect}
      contentClassName="min-w-56"
    />
  );
}
