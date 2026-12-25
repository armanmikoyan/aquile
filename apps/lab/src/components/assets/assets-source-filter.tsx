"use client";

import {
  CaretDownIcon as CaretDown,
  CheckIcon as Check,
  CloudArrowUpIcon as CloudArrowUp,
  FireIcon as Fire,
  HeartIcon as Heart,
  SparkleIcon as Sparkle,
  SquaresFourIcon as SquaresFour,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import { useHaptics } from "@/hooks/use-haptics";
import type { MediaSourceFilter } from "@/lib/media/types";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { Skeleton } from "@/ui/skeleton";
import { ASSETS_COPY, SOURCE_FILTERS } from "./constants";

const SOURCE_ICONS: Record<MediaSourceFilter, Icon> = {
  all: SquaresFour,
  favorites: Heart,
  viral: Fire,
  generated: Sparkle,
  uploaded: CloudArrowUp,
};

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
  const resolvedOptions = options ?? SOURCE_FILTERS;
  const active = resolvedOptions.find((option) => option.value === source) ?? resolvedOptions[0];
  const ActiveIcon = active ? SOURCE_ICONS[active.value] : null;
  const showCounts = Boolean(counts && counts.all > 0);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          disabled={loading}
          aria-label={`${ASSETS_COPY.sourceFilterLabel}: ${active?.label ?? ""}`}
          className="h-auto min-h-11 w-full justify-between gap-2 py-2 disabled:opacity-100 sm:min-h-9 sm:w-auto lg:min-h-8"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            {ActiveIcon ? <ActiveIcon weight="bold" aria-hidden className="size-3.5 text-muted-foreground" /> : null}
            <span className="truncate">{active?.label}</span>
            {loading ? (
              <Skeleton className="h-3 w-4 rounded-sm" />
            ) : showCounts ? (
              <span className="tabular-nums text-2xs text-muted-foreground">{counts?.[source]}</span>
            ) : null}
          </span>
          <CaretDown weight="bold" className="size-3 text-muted-foreground/80" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-48 p-1">
        <DropdownMenuRadioGroup
          value={source}
          onValueChange={(value) => {
            if (value === source) return;
            pulse(8);
            onSourceChange?.(value as MediaSourceFilter);
          }}
        >
          {resolvedOptions.map((option) => {
            const OptionIcon = SOURCE_ICONS[option.value];

            return (
              <DropdownMenuRadioItem
                key={option.value}
                value={option.value}
                className="group/source min-h-11 gap-2 rounded-lg px-2.5 py-2 lg:min-h-7"
              >
                <OptionIcon weight="bold" aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1 font-medium text-foreground">{option.label}</span>
                {showCounts ? (
                  <span className="tabular-nums text-2xs text-muted-foreground">{counts?.[option.value]}</span>
                ) : null}
                <Check
                  weight="bold"
                  aria-hidden
                  className="size-4 shrink-0 text-foreground opacity-0 transition-opacity group-data-[state=checked]/source:opacity-100"
                />
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
