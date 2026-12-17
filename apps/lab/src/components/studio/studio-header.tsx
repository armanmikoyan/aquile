"use client";

import { NAV_FEATURE_ICONS } from "@/components/nav/constants";
import { cn } from "cn";
import { MovingTabIndicator, useMovingTabIndicator } from "@/motion/moving-tab-indicator";
import { STUDIO_LABELS, TASK_ICON_KEYS } from "./constants";
import type { StudioHeaderProps } from "./types";

export function StudioHeader({ mode, task = null, taskTabs = [], onTaskChange }: StudioHeaderProps) {
  const { containerRef, rect } = useMovingTabIndicator(task);

  return (
    <div className="flex min-h-14 shrink-0 items-center gap-3 bg-background px-3 py-2 sm:px-4">
      <span className="hidden shrink-0 whitespace-nowrap text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground sm:inline">
        {STUDIO_LABELS[mode]}
      </span>
      {taskTabs.length > 0 ? (
        <div
          ref={containerRef}
          role="group"
          aria-label={STUDIO_LABELS[mode]}
          className="relative flex min-w-0 items-center gap-1 overflow-x-auto rounded-xl bg-surface-inset p-1"
        >
          <MovingTabIndicator rect={rect} />
          {taskTabs.map((tab) => {
            const selected = task === tab.task;
            const Icon = NAV_FEATURE_ICONS[TASK_ICON_KEYS[tab.task]];

            return (
              <button
                key={tab.task}
                type="button"
                disabled={!tab.enabled}
                aria-pressed={selected}
                onClick={() => onTaskChange?.(tab.task)}
                className={cn(
                  "relative flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3.5 sm:text-[0.8125rem]",
                  selected
                    ? "text-brand"
                    : "text-muted-foreground hover:text-foreground disabled:hover:text-muted-foreground",
                )}
              >
                {Icon ? (
                  <Icon
                    weight="bold"
                    aria-hidden
                    className={cn(
                      "relative z-10 size-3.5 shrink-0",
                      selected ? "text-brand" : "text-current opacity-70",
                    )}
                  />
                ) : null}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
