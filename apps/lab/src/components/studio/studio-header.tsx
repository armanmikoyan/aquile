"use client";

import { CaretUpDownIcon as CaretUpDown, CheckIcon as Check, ImageIcon } from "@phosphor-icons/react/ssr";
import { NAV_FEATURE_ICONS } from "@/components/nav/constants";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { STUDIO_LABELS, TASK_ICON_KEYS } from "./constants";
import type { StudioHeaderProps, StudioTaskTabsProps } from "./types";
import type { GenerationTask } from "@/lib/catalog/types";

export function StudioHeader({ mode }: StudioHeaderProps) {
  return (
    <div className="flex min-h-14 shrink-0 items-center bg-background px-3 py-2 sm:px-4">
      <span className="whitespace-nowrap text-label font-medium text-muted-foreground">{STUDIO_LABELS[mode]}</span>
    </div>
  );
}

export function StudioTaskIcon({ task, className }: { task: GenerationTask; className?: string }) {
  const Icon = NAV_FEATURE_ICONS[TASK_ICON_KEYS[task]] ?? ImageIcon;

  return <Icon weight="bold" aria-hidden className={className} />;
}

export function StudioTaskSelect({ mode, task = null, taskTabs = [], onTaskChange }: StudioTaskTabsProps) {
  if (taskTabs.length === 0) return null;

  const selected = taskTabs.find((tab) => tab.task === task) ?? taskTabs[0];
  if (!selected) return null;

  return (
    <div className="w-full min-w-0 shrink-0 px-2 sm:px-4 pt-1 pb-2 sm:pt-2 sm:pb-3 lg:px-0 lg:pt-0">
      <div role="group" aria-label={STUDIO_LABELS[mode]} className="w-full">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="h-11 w-full justify-between rounded-xl border-0 bg-surface-inset p-1 font-normal hover:bg-surface-hover"
            >
              <span className="flex h-9 w-full min-w-0 items-center justify-between rounded-lg px-3 text-left sm:px-3.5">
                <span className="flex min-w-0 items-center gap-2">
                  <StudioTaskIcon
                    task={selected.task}
                    className="size-4.5 lg:size-3.5 shrink-0 text-muted-foreground"
                  />
                  <span className="truncate text-xs font-medium sm:text-xs">{selected.label}</span>
                </span>
                <CaretUpDown weight="bold" className="size-4.5 lg:size-3.5 shrink-0 text-muted-foreground/80" />
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="p-1 text-xs">
            <DropdownMenuRadioGroup
              value={selected.task}
              onValueChange={(value) => onTaskChange?.(value as GenerationTask)}
            >
              {taskTabs.map((tab) => (
                <DropdownMenuRadioItem
                  key={tab.task}
                  value={tab.task}
                  disabled={!tab.enabled}
                  className="group/task gap-2 rounded-lg px-2.5 py-2.5 text-xs"
                >
                  <StudioTaskIcon task={tab.task} className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate font-medium text-foreground">{tab.label}</span>
                  <Check
                    weight="bold"
                    className="ml-auto size-4 shrink-0 text-brand opacity-0 transition-opacity group-data-[state=checked]/task:opacity-100"
                  />
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
