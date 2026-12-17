"use client";

import { cn } from "cn";
import { STUDIO_LABELS } from "./constants";
import type { StudioHeaderProps } from "./types";

export function StudioHeader({ mode, task = null, taskTabs = [], onTaskChange }: StudioHeaderProps) {
  return (
    <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 bg-background px-3 py-2 sm:px-4">
      <span className="hidden shrink-0 whitespace-nowrap text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground sm:inline">
        {STUDIO_LABELS[mode]}
      </span>
      {taskTabs.length > 0 ? (
        <div
          role="group"
          aria-label={STUDIO_LABELS[mode]}
          className="flex min-w-0 flex-wrap items-center gap-1 rounded-xl bg-surface-inset p-1"
        >
          {taskTabs.map((tab) => {
            const selected = task === tab.task;

            return (
              <button
                key={tab.task}
                type="button"
                disabled={!tab.enabled}
                aria-pressed={selected}
                onClick={() => onTaskChange?.(tab.task)}
                className={cn(
                  "flex h-9 items-center rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3.5 sm:text-[0.8125rem]",
                  selected
                    ? "bg-brand/10 text-brand"
                    : "text-muted-foreground hover:text-foreground disabled:hover:text-muted-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
