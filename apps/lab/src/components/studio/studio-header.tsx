"use client";

import { CaretUpDownIcon as CaretUpDown, ImageIcon } from "@phosphor-icons/react/ssr";
import { NAV_FEATURE_ICONS } from "@/components/nav/constants";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { WORKFLOW_PARENT, STANDARD_LABEL, STUDIO_LABELS, TASK_ICON_KEYS } from "./constants";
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

const parent = (key: GenerationTask) => WORKFLOW_PARENT[key] ?? key;
export function StudioTaskSelect({ mode, task = null, taskTabs = [], onTaskChange }: StudioTaskTabsProps) {
  if (taskTabs.length === 0) return null;

  const primary = taskTabs.filter(
    (tab, index) => taskTabs.findIndex((item) => parent(item.task) === parent(tab.task)) === index,
  );
  const selected = primary.find((tab) => task && parent(tab.task) === parent(task)) ?? primary[0];
  if (!selected) return null;
  const workflows = taskTabs.filter((tab) => parent(tab.task) === parent(selected.task));
  const options = workflows.map((tab) => ({ value: tab.task, label: STANDARD_LABEL[tab.task] ?? tab.label }));
  const value = task && workflows.some((tab) => tab.task === task) ? task : selected.task;

  return (
    <div className="w-full min-w-0 shrink-0 px-2 sm:px-4 pt-1 pb-2 sm:pt-2 sm:pb-3 lg:px-0 lg:pt-0">
      <div role="group" aria-label={STUDIO_LABELS[mode]} className="w-full">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="w-full justify-between bg-surface-inset px-3 text-xs max-lg:text-xs"
            >
              <span className="flex min-w-0 items-center gap-2">
                <StudioTaskIcon task={selected.task} className="size-4 shrink-0 text-muted-foreground" />
                <span className="truncate font-medium">{selected.label}</span>
              </span>
              <CaretUpDown weight="bold" className="size-4 shrink-0 text-muted-foreground/80" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="p-1 text-xs">
            <DropdownMenuRadioGroup
              value={selected.task}
              onValueChange={(key) => onTaskChange?.(key as GenerationTask)}
            >
              {primary.map((tab) => (
                <DropdownMenuRadioItem key={tab.task} value={tab.task} disabled={!tab.enabled}>
                  <StudioTaskIcon task={tab.task} className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate font-medium text-foreground">{tab.label}</span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {options.length > 1 && (
        <div className="mt-2">
          {options.length <= 3 ? (
            <SegmentedTabs<GenerationTask>
              fullWidth
              ariaLabel="Workflow"
              options={options}
              value={value}
              onValueChange={(next) => onTaskChange?.(next)}
            />
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  aria-label="Edit type"
                  className="w-full justify-between bg-surface-inset"
                >
                  {options.find((o) => o.value === value)?.label}
                  <CaretUpDown />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuRadioGroup value={value} onValueChange={(key) => onTaskChange?.(key as GenerationTask)}>
                  {options.map((o) => (
                    <DropdownMenuRadioItem key={o.value} value={o.value}>
                      {o.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}
    </div>
  );
}
