"use client";

import { useEffect, useRef } from "react";
import { SlidersHorizontalIcon } from "@phosphor-icons/react/ssr";
import { ModelLogo } from "@/components/model/model-logo";
import { SheetHandle } from "@/ui/sheet-handle";
import { Button } from "@/ui/button";

import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import { formatDuration } from "./utils";
import { STUDIO_COPY } from "./constants";
import { StudioAspectField } from "./studio-aspect-field";
import { StudioCostFooter } from "./studio-cost-footer";
import { StudioDurationField } from "./studio-duration-field";
import { WorkflowSettings } from "./workflow-settings";
import { StudioTaskSelect } from "./studio-header";
import { StudioInputsField } from "./inputs/studio-inputs-field";
import { UpscaleControls } from "./upscale-controls";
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
  const drawer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!compact || !expanded) return;
    let nested = false;
    function trackNestedPicker() {
      nested = !!drawer.current?.querySelector(
        '[aria-haspopup][aria-expanded="true"], [aria-autocomplete][aria-expanded="true"]',
      );
    }
    function dismiss(event: MouseEvent) {
      if (event.detail && nested) return;
      const target = event.target;
      if (!(target instanceof Element) || drawer.current?.contains(target)) return;
      // Nested menus and reference pickers render in portals outside the drawer.
      if (target.closest('[data-radix-popper-content-wrapper], [role="dialog"], [data-reference-picker]')) return;
      onExpandedChange(false);
    }
    document.addEventListener("pointerdown", trackNestedPicker, true);
    document.addEventListener("click", dismiss, true);
    return () => {
      document.removeEventListener("pointerdown", trackNestedPicker, true);
      document.removeEventListener("click", dismiss, true);
    };
  }, [compact, expanded, onExpandedChange]);

  const { taskFields } = studio;
  const inlineInputs =
    studio.task !== null &&
    ["motion_control", "lip_sync", "video_to_audio", "character_swap", "extend_video"].includes(studio.task);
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
    <div
      ref={drawer}
      className="relative z-20 [--safe-bottom:env(safe-area-inset-bottom)] [--handle-height:calc(2.75rem+var(--safe-bottom))] h-(--handle-height) shrink-0 lg:contents"
    >
      <div
        className={cn(
          "flex w-full flex-col bg-surface max-lg:bg-surface-raised max-lg:rounded-t-3xl max-lg:overflow-hidden max-lg:absolute max-lg:bottom-0 max-lg:max-h-[65dvh] max-lg:motion-safe:transition-transform data-dragging:transition-none! max-lg:duration-300 max-lg:ease-out lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-2 lg:mb-4 lg:ml-4 lg:w-88 lg:min-h-0 lg:bg-transparent",
          !expanded && "max-lg:translate-y-[calc(100%_-_var(--handle-height))]",
        )}
      >
        {!compact && taskSelect}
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
          className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface max-lg:bg-surface-raised lg:rounded-lg"
        >
          {compact && taskSelect}
          {studio.task === "upscale" ? (
            <UpscaleControls studio={studio} />
          ) : (
            <div
              className={cn(
                "relative isolate min-h-0 flex-1 px-3 sm:px-4 lg:p-4 lg:space-y-4 overflow-y-auto",
                studio.taskSlots.some((slot) => slot.role === "first_frame") &&
                  "lg:[--prompt-min-height:clamp(5rem,calc(100dvh_-_51rem),14rem)]",
              )}
            >
              {!compact && (
                <div className="hidden lg:block">
                  <StudioModelField studio={studio} />
                </div>
              )}
              {inlineInputs && (
                <div className="max-lg:mb-3">
                  <StudioInputsField studio={studio} />
                </div>
              )}
              {taskFields.prompt ? <StudioPromptField studio={studio} /> : null}
              <div className="flex items-center gap-2 pt-2 lg:hidden">
                <dl className="flex min-w-0 flex-1 items-center gap-1.5 text-label tabular-nums text-foreground [&>div]:rounded-md [&>div]:bg-surface-inset [&>div]:px-2 [&>div]:py-1">
                  <div className="min-w-0">
                    <dt className="sr-only">{STUDIO_COPY.controls.model}</dt>
                    <dd
                      className="flex items-center gap-1.5 [&>:first-child]:size-4"
                      title={studio.selectedModel.displayName}
                    >
                      <ModelLogo vendor={studio.selectedModel.vendor} />
                      <span className="truncate">{studio.selectedModel.displayName}</span>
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
                  defaultOpen={compact && !inlineInputs && studio.validation.inputs.length > 0}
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
                    className="p-4 space-y-3 max-h-[60dvh] overflow-y-auto"
                  >
                    <h2 className="mb-3 card-title">{STUDIO_COPY.controls.settings}</h2>
                    <StudioModelField studio={studio} compact />
                    <div className="mt-4 empty:hidden">{!inlineInputs && <StudioInputsField studio={studio} />}</div>
                    {settings}
                    <WorkflowSettings studio={studio} />
                  </PopoverContent>
                </Popover>
              </div>
              {!compact && (
                <div className="hidden lg:block space-y-4 empty:hidden">
                  {!inlineInputs && <StudioInputsField studio={studio} />}
                  {settings}
                  <WorkflowSettings studio={studio} />
                </div>
              )}
            </div>
          )}
          <StudioCostFooter studio={studio} />
        </aside>
      </div>
    </div>
  );
}
