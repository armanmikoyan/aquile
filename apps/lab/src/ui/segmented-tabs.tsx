"use client";

import { useRef, type ReactNode } from "react";
import { Skeleton } from "@/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/ui/tabs";
import { cn } from "cn";
import { MovingTabIndicator, useMovingTabIndicator } from "@/motion/moving-tab-indicator";
import { useHaptics } from "@/hooks/use-haptics";
import type { Icon as LucideIcon } from "@phosphor-icons/react";

type SegmentedTabsOption<T extends string> = {
  value: T;
  label: ReactNode;
  icon?: LucideIcon;
  count?: number | null;
};

type SegmentedTabsAppearance = "default" | "studio";

type SegmentedTabsProps<T extends string> = {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly SegmentedTabsOption<T>[];
  ariaLabel: string;
  className?: string;
  /** Background for the tab rail; defaults to the container surface. */
  listClassName?: string;
  appearance?: SegmentedTabsAppearance;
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
  appearance = "default",
  fullWidth = false,
  scrollable = false,
}: SegmentedTabsProps<T>) {
  const { pulse } = useHaptics();
  const pulsed = useRef<T | null>(null);
  const { containerRef, rect } = useMovingTabIndicator(appearance === "studio" ? value : null);
  const list = (
    <TabsList
      ref={containerRef}
      aria-label={ariaLabel}
      appearance={appearance}
      className={cn(
        appearance === "studio"
          ? "relative group-data-horizontal/tabs:h-auto gap-1 rounded-xl bg-surface-inset p-1"
          : "group-data-horizontal/tabs:h-filter gap-0 rounded-lg bg-surface-inset p-0.5",
        "max-lg:gap-1 max-lg:rounded-lg max-lg:p-0.5 max-sm:w-full",
        appearance === "studio" && "max-lg:w-full",
        fullWidth && "flex w-full",
        listClassName,
      )}
    >
      {appearance === "studio" ? (
        <MovingTabIndicator rect={rect} className="max-lg:inset-y-0.5 max-lg:rounded-md" />
      ) : null}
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
              appearance === "studio"
                ? cn(
                    "relative flex h-9 flex-none items-center gap-1.5 rounded-lg px-3 py-0 text-xs font-medium whitespace-nowrap lg:px-3.5",
                    // Paint the selection until the moving indicator has been measured.
                    active &&
                      !rect &&
                      "before:absolute before:-inset-px before:rounded-lg before:bg-surface-hover max-lg:before:rounded-md",
                    active
                      ? "text-foreground data-active:text-foreground"
                      : "text-muted-foreground hover:text-foreground [&_svg]:opacity-70",
                  )
                : "flex-none gap-1.5 rounded-md px-2.5 text-xs font-medium group-data-[variant=default]/tabs-list:data-active:shadow-none data-active:bg-surface-hover data-active:text-foreground lg:px-2.5 lg:text-xs",
              "max-lg:h-control-sm max-lg:min-w-0 max-lg:gap-1 max-lg:rounded-md max-lg:py-0 max-lg:text-label max-lg:data-[state=inactive]:text-muted-foreground max-sm:flex-1 max-sm:px-1",
              appearance === "studio" && "max-lg:flex-1 max-lg:px-1",
              fullWidth && "flex-1",
            )}
          >
            {Icon ? (
              <Icon
                weight="bold"
                aria-hidden
                className={appearance === "studio" ? "relative z-10 size-3.5 shrink-0" : "size-3 max-lg:size-3.5"}
              />
            ) : null}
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
