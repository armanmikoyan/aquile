"use client";

import { PricingIcon } from "@/components/sidebar/pricing-icon";
import { StudioSelectField } from "./studio-select-field";
import type { StudioScopedProps } from "./types";

export function StudioResolutionField({
  studio,
}: StudioScopedProps<"resolution" | "resolutionLabel" | "resolutionOptions" | "setResolution">) {
  return (
    <StudioSelectField
      label={studio.resolutionLabel}
      icon={<PricingIcon weight="bold" className="size-3.5 text-current" />}
      value={studio.resolution}
      options={studio.resolutionOptions.map((value) => ({ value, label: value }))}
      onChange={studio.setResolution}
    />
  );
}
