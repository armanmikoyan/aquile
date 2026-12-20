"use client";

import { cn } from "cn";
import { useHaptics } from "@/hooks/use-haptics";
import type { MediaSourceFilter } from "@/lib/media/types";
import { ASSETS_COPY, SOURCE_FILTERS } from "./constants";

/** A quiet text rail for the second facet: the kind stays the primary tabs. */
type SourceOption = { value: MediaSourceFilter; label: string };

export function AssetsSourceFilter({
  source,
  counts,
  onSourceChange,
  options = SOURCE_FILTERS,
  showCounts = true,
  showLabel = true,
}: {
  source: MediaSourceFilter;
  counts: Record<MediaSourceFilter, number>;
  onSourceChange: (source: MediaSourceFilter) => void;
  options?: readonly SourceOption[];
  showCounts?: boolean;
  showLabel?: boolean;
}) {
  const { pulse } = useHaptics();

  return (
    <div className="flex flex-wrap items-center gap-3">
      {showLabel ? <span className="text-xs text-muted-foreground">{ASSETS_COPY.sourceLabel}</span> : null}

      <div
        role="group"
        aria-label={ASSETS_COPY.sourceFilterLabel}
        className="flex flex-wrap items-center gap-x-3 gap-y-1.5"
      >
        {options.map((option) => {
          const active = option.value === source;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => {
                if (active) return;
                pulse(8);
                onSourceChange(option.value);
              }}
              className={cn(
                "relative flex h-7 shrink-0 items-center gap-1 text-xs font-medium transition-colors",
                active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
              {showCounts ? (
                <span
                  className={cn(
                    "tabular-nums text-[0.6875rem]",
                    active ? "text-foreground/55" : "text-muted-foreground/60",
                  )}
                >
                  {counts[option.value]}
                </span>
              ) : null}
              {active ? <span className="absolute inset-x-0 -bottom-1 h-px bg-foreground" /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
