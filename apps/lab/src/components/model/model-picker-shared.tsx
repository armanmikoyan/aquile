"use client";

import { isMobile } from "@/hooks/use-mobile";
import { useEffect, type ReactNode, type RefObject } from "react";
import { MagnifyingGlassIcon as Search } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import type { ModelOption } from "@/lib/catalog/types";
import { MODEL_PICKER_COPY } from "./constants";
import { ModelRow } from "./model-row";

export function ModelList({
  models,
  value,
  isUnavailable,
  unavailableTooltip,
  onSelect,
}: {
  models: readonly ModelOption[];
  value: string;
  isUnavailable?: (model: ModelOption) => boolean;
  unavailableTooltip?: (model: ModelOption) => string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-1">
      {models.map((model) => (
        <ModelRow
          key={model.id}
          model={model}
          selected={model.id === value}
          unavailable={isUnavailable?.(model)}
          unavailableTooltip={unavailableTooltip?.(model)}
          onSelect={onSelect}
          plainMark
        />
      ))}
    </div>
  );
}

export function EmptyResults() {
  return (
    <div className="grid place-items-center px-4 py-10 text-center">
      <Search weight="bold" className="size-5 text-muted-foreground/60" />
      <p className="mt-2 font-medium text-foreground">{MODEL_PICKER_COPY.noResults}</p>
      <p className="mt-1 text-muted-foreground">{MODEL_PICKER_COPY.noResultsBody}</p>
    </div>
  );
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn("px-2 pb-1 pt-2 text-2xs font-medium uppercase tracking-[0.16em] text-muted-foreground", className)}
    >
      {children}
    </p>
  );
}

export function useSearchFocus(ref: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    if (isMobile()) return;
    const frame = window.requestAnimationFrame(() => ref.current?.focus());

    return () => window.cancelAnimationFrame(frame);
  }, [ref]);
}
