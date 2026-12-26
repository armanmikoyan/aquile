"use client";

import { SlidersHorizontalIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";

import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import { formatDuration } from "./utils";
import { STUDIO_COPY } from "./constants";
import { StudioAspectField } from "./studio-aspect-field";
import { StudioCostFooter } from "./studio-cost-footer";
import { StudioDurationField } from "./studio-duration-field";
import { StudioTaskSelect } from "./studio-header";
import { StudioInputsField } from "./inputs/studio-inputs-field";
import { StudioModelField } from "./studio-model-field";
import { StudioPromptField } from "./studio-prompt-field";
import { StudioResolutionField } from "./studio-resolution-field";
import { cn } from "cn";
import type { StudioScopedProps } from "./types";

export function StudioControls({ studio, compact }: StudioScopedProps & { compact: boolean }) {
  const { taskFields } = studio;
  const showAspect = taskFields.aspect && studio.aspectOptions.length > 0;
  const showResolution = taskFields.resolution && studio.resolutionOptions.some((option) => option !== "Original");
  const showDuration = taskFields.duration && studio.durationOptions.length > 0;

  const taskSelect = (
    <StudioTaskSelect mode={studio.mode} task={studio.task} taskTabs={studio.taskTabs} onTaskChange={studio.setTask} />
  );
  const settings =
    showAspect || showResolution || showDuration ? (
      <div
        className={cn(
          "grid gap-2 [&>div]:mt-0 [&>div]:min-w-0",
          compact && "mt-4 gap-3",
          showAspect && showResolution && "lg:grid-cols-2",
          showDuration && "lg:[&>:last-child]:col-span-full",
        )}
      >
        {showAspect ? <StudioAspectField studio={studio} /> : null}
        {showResolution ? <StudioResolutionField studio={studio} /> : null}
        {showDuration ? <StudioDurationField studio={studio} /> : null}
      </div>
    ) : null;
  return (
    <div className="flex max-lg:max-h-[65dvh] w-full shrink-0 flex-col lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-2 lg:mb-4 lg:ml-4 lg:w-88 lg:min-h-0 xl:w-92">
      {!compact && <div className="hidden lg:contents">{taskSelect}</div>}
      <aside className="flex min-h-0 flex-1 flex-col bg-surface lg:overflow-hidden lg:rounded-lg">
        <div className="relative isolate min-h-0 flex-1 px-3 pt-3 sm:p-4 lg:space-y-4 overflow-y-auto [&>div]:mt-0">
          {!compact && (
            <div className="hidden lg:block [&>div]:mt-0">
              <StudioModelField studio={studio} />
            </div>
          )}
          {taskFields.prompt ? <StudioPromptField studio={studio} /> : null}
          <div className="flex items-center gap-2 pt-2 lg:hidden">
            <dl className="flex min-w-0 flex-1 items-center gap-1.5 text-2xs text-foreground">
              <div className="min-w-0 rounded-md bg-surface-inset px-2 py-1">
                <dt className="sr-only">{STUDIO_COPY.controls.model}</dt>
                <dd className="truncate" title={studio.selectedModel.displayName}>
                  {studio.selectedModel.displayName}
                </dd>
              </div>
              {showDuration && (
                <div className="shrink-0 rounded-md bg-surface-inset px-2 py-1">
                  <dt className="sr-only">{STUDIO_COPY.controls.duration}</dt>
                  <dd>{formatDuration(studio.duration)}</dd>
                </div>
              )}
              {showResolution && (
                <div className="shrink-0 rounded-md bg-surface-inset px-2 py-1">
                  <dt className="sr-only">{studio.resolutionLabel}</dt>
                  <dd>{studio.resolution}</dd>
                </div>
              )}
            </dl>
            <Popover
              key={`${compact}-${studio.validation.version}`}
              defaultOpen={compact && studio.validation.inputs.length > 0}
            >
              <PopoverTrigger asChild>
                <Button
                  variant="secondary"
                  size="icon"
                  className="relative size-9 shrink-0 after:absolute after:-inset-1"
                  aria-label="Studio settings"
                >
                  <SlidersHorizontalIcon className="size-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent aria-label="Studio settings" className="max-h-[80dvh] overflow-y-auto p-4">
                <h2 className="mb-3 text-sm font-medium">Studio settings</h2>
                <StudioModelField studio={studio} compact />
                <div className="mt-4 empty:hidden">
                  <StudioInputsField studio={studio} />
                </div>
                {settings}
              </PopoverContent>
            </Popover>
          </div>
          {!compact && (
            <div className="hidden lg:block space-y-4 empty:hidden">
              <StudioInputsField studio={studio} />
              {settings}
            </div>
          )}
        </div>
        <StudioCostFooter studio={studio} />
      </aside>
    </div>
  );
}
