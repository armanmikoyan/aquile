"use client";

import { useRef, type ReactNode } from "react";
import { Skeleton } from "@/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/ui/tabs";
import { cn } from "cn";
import { useHaptics } from "@/hooks/use-haptics";
import type { Icon as LucideIcon } from "@phosphor-icons/react";

type SegmentedTabsOption<T extends string> = {
  value: T;
  label: ReactNode;
  icon?: LucideIcon;
  count?: number | null;
};

type SegmentedTabsProps<T extends string> = {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly SegmentedTabsOption<T>[];
  ariaLabel: string;
  className?: string;
  /** Background for the tab rail; defaults to the container surface. */
  listClassName?: string;
  compact?: boolean;
  fullWidth?: boolean;
  scrollable?: boolean;
};

export function SegmentedTabs<T extends string>({
  value,
  onValueChange,
  options,
  ariaLabel,
  className,
  listClassName,
  compact = false,
  fullWidth = false,
  scrollable = false,
}: SegmentedTabsProps<T>) {
  const { pulse } = useHaptics();
  const pulsed = useRef<T | null>(null);
  const list = (
    <TabsList
      activeValue={value}
      aria-label={ariaLabel}
      className={cn("max-sm:w-full", fullWidth && "flex w-full", listClassName)}
    >
      {options.map((option) => {
        const Icon = option.icon;
        const active = option.value === value;
        return (
          <TabsTrigger
            key={option.value}
            value={option.value}
            // The panel lives outside this control, so Radix's default
            // `aria-controls` would point at a node that never renders.
            aria-controls={undefined}
            className={cn(
              "flex h-9 flex-none items-center gap-1.5 rounded-lg px-3 py-0 text-xs font-medium whitespace-nowrap lg:px-3.5",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground [&_svg]:opacity-70",
              "max-lg:h-control-sm max-lg:min-w-0 max-lg:gap-1 max-lg:rounded-md max-lg:text-label max-lg:flex-1 max-sm:px-1",
              compact && "lg:h-7 lg:px-2.5 lg:gap-1",
              fullWidth && "flex-1",
            )}
          >
            {Icon ? <Icon weight="bold" aria-hidden className="size-3.5 shrink-0" /> : null}
            <span className="relative z-10">{option.label}</span>
            {option.count !== undefined ? (
              <span className="max-md:hidden relative z-10 inline-flex min-w-[2ch] items-center tabular-nums text-2xs text-muted-foreground/60">
                {option.count ?? <Skeleton className="h-3 w-[2ch] rounded" />}
              </span>
            ) : null}
          </TabsTrigger>
        );
      })}
    </TabsList>
  );

  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        if (next === value) return;
        // Radix can report the same change twice before the value prop
        // updates; pulse once per destination.
        const destination = next as T;
        if (pulsed.current !== destination) {
          pulsed.current = destination;
          pulse(8);
        }
        onValueChange(destination);
      }}
      className={className}
    >
      {scrollable ? <div className="no-scrollbar -mx-1 overflow-x-auto overflow-y-hidden px-1">{list}</div> : list}
    </Tabs>
  );
}
