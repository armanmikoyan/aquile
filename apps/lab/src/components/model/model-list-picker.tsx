"use client";

import { useMemo, type ReactNode } from "react";
import type { ModelOption } from "@/lib/catalog/types";
import { featuredModels } from "@/lib/catalog/options";
import { MODEL_PICKER_COPY } from "./constants";
import { ModelList, SectionLabel } from "./model-picker-shared";

export function ListPicker({
  models,
  value,
  footer,
  isUnavailable,
  unavailableTooltip,
  onSelect,
}: {
  models: readonly ModelOption[];
  value: string;
  footer?: ReactNode;
  isUnavailable?: (model: ModelOption) => boolean;
  unavailableTooltip?: (model: ModelOption) => string;
  onSelect: (id: string) => void;
}) {
  const featured = useMemo(() => featuredModels(models), [models]);
  const featuredIds = useMemo(() => new Set(featured.map((model) => model.id)), [featured]);
  const rest = useMemo(() => models.filter((model) => !featuredIds.has(model.id)), [models, featuredIds]);
  return (
    <div className="flex max-h-[min(75dvh,36rem)] md:max-h-[30rem] lg:max-h-[min(30rem,var(--radix-popover-content-available-height))] flex-col text-xs">
      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        <SectionLabel>{MODEL_PICKER_COPY.featured}</SectionLabel>
        <ModelList
          models={featured}
          value={value}
          isUnavailable={isUnavailable}
          unavailableTooltip={unavailableTooltip}
          onSelect={onSelect}
        />
        {rest.length > 0 ? (
          <SectionLabel className="mt-2.5 border-t border-border pt-2.5">{MODEL_PICKER_COPY.all}</SectionLabel>
        ) : null}
        {rest.length > 0 ? (
          <ModelList
            models={rest}
            value={value}
            isUnavailable={isUnavailable}
            unavailableTooltip={unavailableTooltip}
            onSelect={onSelect}
          />
        ) : null}
      </div>

      {footer ? <div className="border-t border-border p-1.5">{footer}</div> : null}
    </div>
  );
}
