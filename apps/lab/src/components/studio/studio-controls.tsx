"use client";

import { SlidersHorizontalIcon } from "@phosphor-icons/react/ssr";
import { SheetHandle } from "@/ui/sheet-handle";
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

type StudioControlsProps = StudioScopedProps & {
  compact: boolean;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
};

export function StudioControls({ studio, compact, expanded, onExpandedChange }: StudioControlsProps) {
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
          "grid gap-3",
          compact && "mt-4",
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
    <div className="relative z-20 [--safe-bottom:env(safe-area-inset-bottom)] [--handle-height:calc(2.75rem+var(--safe-bottom))] h-(--handle-height) shrink-0 lg:contents">
      <div
        className={cn(
          "flex w-full flex-col bg-surface max-lg:rounded-t-3xl max-lg:overflow-hidden max-lg:absolute max-lg:bottom-0 max-lg:max-h-[65dvh] max-lg:motion-safe:transition-transform data-dragging:transition-none! max-lg:duration-300 max-lg:ease-out lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-2 lg:mb-4 lg:ml-4 lg:w-88 lg:min-h-0 xl:w-92 lg:bg-transparent",
          !expanded && "max-lg:translate-y-[calc(100%_-_var(--handle-height))]",
        )}
      >
        {!compact && <div className="hidden lg:contents">{taskSelect}</div>}
        <SheetHandle
          slide
          expanded={expanded}
          onExpandedChange={onExpandedChange}
          aria-label={expanded ? STUDIO_COPY.controls.closeSettings : STUDIO_COPY.controls.openSettings}
          aria-controls="studio-generation-controls"
          className="h-(--handle-height) pb-(--safe-bottom) focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground"
        />
        <aside
          id="studio-generation-controls"
          inert={compact && !expanded}
          className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface lg:rounded-lg"
        >
          <div className="relative isolate min-h-0 flex-1 px-3 sm:px-4 lg:p-4 lg:space-y-4 overflow-y-auto">
            {!compact && (
              <div className="hidden lg:block">
                <StudioModelField studio={studio} />
              </div>
            )}
            {taskFields.prompt ? <StudioPromptField studio={studio} /> : null}
            <div className="flex items-center gap-2 pt-2 lg:hidden">
              <dl className="flex min-w-0 flex-1 items-center gap-2 text-2xs tabular-nums text-muted-foreground [&>div+div]:border-l [&>div+div]:border-border [&>div+div]:pl-2">
                <div className="min-w-0 text-foreground">
                  <dt className="sr-only">{STUDIO_COPY.controls.model}</dt>
                  <dd className="truncate" title={studio.selectedModel.displayName}>
                    {studio.selectedModel.displayName}
                  </dd>
                </div>
                {showDuration && (
                  <div className="shrink-0">
                    <dt className="sr-only">{STUDIO_COPY.controls.duration}</dt>
                    <dd>{formatDuration(studio.duration)}</dd>
                  </div>
                )}
                {showResolution && (
                  <div className="shrink-0">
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
                    aria-label={STUDIO_COPY.controls.settings}
                  >
                    <SlidersHorizontalIcon className="size-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  aria-label={STUDIO_COPY.controls.settings}
                  className="max-h-[80dvh] overflow-y-auto p-4"
                >
                  <h2 className="mb-3 text-xs font-medium">{STUDIO_COPY.controls.settings}</h2>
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
    </div>
  );
}
