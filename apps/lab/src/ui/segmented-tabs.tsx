"use client";

import { useRef, type ReactNode } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/ui/tabs";
import { cn } from "cn";
import { MovingTabIndicator, useMovingTabIndicator } from "@/motion/moving-tab-indicator";
import { useHaptics } from "@/hooks/use-haptics";
import type { Icon as LucideIcon } from "@phosphor-icons/react";

type SegmentedTabsOption<T extends string> = {
  value: T;
  label: ReactNode;
  icon?: LucideIcon;
  count?: number;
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
          : "group-data-horizontal/tabs:h-9 gap-0 rounded-lg bg-surface-inset p-0.5 lg:group-data-horizontal/tabs:h-8",
        fullWidth && "flex w-full",
        listClassName,
      )}
    >
      {appearance === "studio" ? <MovingTabIndicator rect={rect} className="max-lg:inset-y-0.5" /> : null}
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
                    "relative flex h-9 flex-none items-center gap-1.5 rounded-lg px-3 py-0 text-xs font-medium whitespace-nowrap sm:px-3.5 sm:text-xs",
                    // Paint the selection until the moving indicator has been measured.
                    active && !rect && "before:absolute before:-inset-px before:rounded-lg before:bg-brand/10",
                    active
                      ? "text-brand data-active:text-brand data-active:hover:text-brand"
                      : "text-muted-foreground hover:text-foreground [&_svg]:opacity-70",
                  )
                : "flex-none gap-1.5 rounded-md px-2.5 text-xs font-medium group-data-[variant=default]/tabs-list:data-active:shadow-none data-active:bg-surface-hover data-active:text-foreground lg:px-2.5 lg:text-xs",
              fullWidth && "flex-1",
            )}
          >
            {Icon ? (
              <Icon
                weight="bold"
                aria-hidden
                className={appearance === "studio" ? "relative z-10 size-4.5 lg:size-3.5 shrink-0" : "size-3"}
              />
            ) : null}
            <span className="relative z-10">{option.label}</span>
            {typeof option.count === "number" ? (
              <span className="tab-count relative z-10 tabular-nums text-2xs text-muted-foreground/60">
                {option.count}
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
