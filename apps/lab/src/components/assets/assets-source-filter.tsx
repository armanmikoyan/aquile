"use client";

import { cn } from "cn";
import { useHaptics } from "@/hooks/use-haptics";
import type { MediaSourceFilter } from "@/lib/media/types";
import { Skeleton } from "@/ui/skeleton";
import { ASSETS_COPY, SOURCE_FILTERS } from "./constants";

type SourceOption = { value: MediaSourceFilter; label: string };

type SourceFilterProps = {
  source: MediaSourceFilter;
  counts?: Record<MediaSourceFilter, number>;
  options?: readonly SourceOption[];
} & (
  | { loading: true; onSourceChange?: never }
  | { loading?: false; onSourceChange: (source: MediaSourceFilter) => void }
);

export function AssetsSourceFilter({ source, counts, onSourceChange, loading = false, options }: SourceFilterProps) {
  const { pulse } = useHaptics();

  return (
    <div className="@container min-w-0 w-full">
      <div
        role="group"
        aria-label={ASSETS_COPY.sourceFilterLabel}
        className={cn(
          "flex w-fit max-w-full items-center gap-0.5 rounded-xl p-1",
          options
            ? "flex-wrap bg-surface @max-sm:w-full @max-sm:[&>button]:basis-1/4"
            : "bg-surface-inset max-sm:w-full",
        )}
      >
        {(options ?? SOURCE_FILTERS).map((option) => {
          const active = option.value === source;

          return (
            <button
              key={option.value}
              type="button"
              disabled={loading}
              aria-pressed={active}
              onClick={() => {
                if (active) return;
                pulse(8);
                onSourceChange?.(option.value);
              }}
              className={cn(
                "flex h-11 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-label font-medium transition-colors focus-visible:ring-2 focus-visible:ring-foreground lg:h-8 lg:px-3 pointer-coarse:min-h-11",
                active ? "bg-surface-hover text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
              {loading ? (
                <Skeleton className="hidden h-3 w-2 rounded-sm @sm:block" />
              ) : counts && counts.all > 0 ? (
                <span className="hidden tabular-nums text-2xs text-muted-foreground @sm:inline">
                  {counts[option.value]}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
