"use client";

import { SlidersHorizontalIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";

import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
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
  const settingsCount = Number(showAspect) + Number(showResolution) + Number(showDuration);

  const taskSelect = (
    <StudioTaskSelect mode={studio.mode} task={studio.task} taskTabs={studio.taskTabs} onTaskChange={studio.setTask} />
  );
  const settings =
    settingsCount > 0 ? (
      <div
        className={cn(
          "grid gap-2 [&>div]:mt-0 [&>div]:min-w-0",
          compact && "mt-4 gap-3",
          settingsCount === 2 && "lg:grid-cols-2",
          settingsCount === 3 && "lg:grid-cols-3",
        )}
      >
        {showAspect ? <StudioAspectField studio={studio} /> : null}
        {showResolution ? <StudioResolutionField studio={studio} /> : null}
        {showDuration ? <StudioDurationField studio={studio} /> : null}
      </div>
    ) : null;
  return (
    <div className="flex max-lg:max-h-[65dvh] w-full shrink-0 flex-col lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-2 lg:mb-4 lg:ml-4 lg:w-96 lg:min-h-0 xl:w-104">
      {!compact && <div className="hidden lg:contents">{taskSelect}</div>}
      <aside className="flex min-h-0 flex-1 flex-col bg-surface lg:overflow-hidden lg:rounded-lg">
        <div className="relative isolate min-h-0 flex-1 px-3 pt-3 sm:p-4 lg:space-y-4 overflow-y-auto [&>div]:mt-0">
          {!compact && (
            <div className="hidden lg:block [&>div]:mt-0">
              <StudioModelField studio={studio} />
            </div>
          )}
          {taskFields.prompt ? <StudioPromptField studio={studio} /> : null}
          {!compact && (
            <div className="hidden lg:block space-y-4 empty:hidden">
              <StudioInputsField studio={studio} />
              {settings}
            </div>
          )}
        </div>
        <StudioCostFooter studio={studio}>
          <Popover
            key={`${compact}-${studio.validation.version}`}
            defaultOpen={compact && studio.validation.inputs.length > 0}
          >
            <PopoverTrigger asChild>
              <Button variant="secondary" size="icon" className="size-control lg:hidden" aria-label="Studio settings">
                <SlidersHorizontalIcon className="size-5" />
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
        </StudioCostFooter>
      </aside>
    </div>
  );
}
