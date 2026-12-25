"use client";

import { SlidersHorizontalIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";

import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import { StudioDurationSlider } from "./studio-duration-slider";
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
  const settingsCount = Number(showAspect) + Number(showResolution) + Number(showDuration);

  const taskSelect = (
    <StudioTaskSelect mode={studio.mode} task={studio.task} taskTabs={studio.taskTabs} onTaskChange={studio.setTask} />
  );
  const settings =
    settingsCount > 0 ? (
      <div
        className={cn(
          "grid gap-2 [&>div]:mt-0 [&>div]:min-w-0",
          settingsCount === 2 && "grid-cols-2",
          settingsCount === 3 && "grid-cols-3 max-sm:[&>div>p>svg]:hidden max-sm:[&_button]:px-2",
        )}
      >
        {showAspect ? <StudioAspectField studio={studio} /> : null}
        {showResolution ? <StudioResolutionField studio={studio} /> : null}
        {showDuration ? <StudioDurationField studio={studio} /> : null}
      </div>
    ) : null;
  return (
    <div className="flex max-lg:max-h-[65dvh] w-full shrink-0 flex-col lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-2 lg:mb-4 lg:ml-4 lg:w-96 lg:min-h-0 xl:w-104">
      {!compact && taskSelect}
      <aside className="flex min-h-0 flex-1 flex-col bg-surface lg:overflow-hidden lg:rounded-lg">
        <div className="relative isolate min-h-0 flex-1 space-y-2 px-3 pt-3 sm:p-4 lg:space-y-4 overflow-y-auto [&>div]:mt-0">
          {!compact && <StudioModelField studio={studio} />}
          {taskFields.prompt ? <StudioPromptField studio={studio} /> : null}
          {!compact && <StudioInputsField studio={studio} />}
          {!compact && settings}
        </div>
        <StudioCostFooter studio={studio}>
          {compact && (
            <Popover key={studio.validation.version} defaultOpen={studio.validation.inputs.length > 0}>
              <PopoverTrigger asChild>
                <Button variant="secondary" size="icon" className="size-11" aria-label="Studio settings">
                  <SlidersHorizontalIcon className="size-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent aria-label="Studio settings" className="max-h-[80dvh] overflow-y-auto p-4">
                <h2 className="mb-3 text-sm font-medium">Studio settings</h2>
                <StudioModelField studio={studio} compact />
                <div className="mt-4 empty:hidden">
                  <StudioInputsField studio={studio} />
                </div>
                {studio.taskTabs.length > 0 && (
                  <Choices label="Task">
                    {studio.taskTabs.map((tab) => (
                      <Choice
                        key={tab.task}
                        selected={studio.task === tab.task}
                        disabled={!tab.enabled}
                        onClick={() => studio.setTask(tab.task)}
                      >
                        {tab.label}
                      </Choice>
                    ))}
                  </Choices>
                )}
                {showAspect && (
                  <Choices label={STUDIO_COPY.controls.aspectRatio}>
                    {studio.aspectOptions.map(({ value }) => (
                      <Choice key={value} selected={studio.aspect === value} onClick={() => studio.setAspect(value)}>
                        {value}
                      </Choice>
                    ))}
                  </Choices>
                )}
                {showResolution && (
                  <Choices label={studio.resolutionLabel}>
                    {studio.resolutionOptions.map((value) => (
                      <Choice
                        key={value}
                        selected={studio.resolution === value}
                        onClick={() => studio.setResolution(value)}
                      >
                        {value}
                      </Choice>
                    ))}
                  </Choices>
                )}
                {showDuration && (
                  <fieldset className="mt-4">
                    <legend className="text-label text-muted-foreground">{STUDIO_COPY.controls.duration}</legend>
                    <StudioDurationSlider
                      options={studio.durationOptions}
                      value={studio.duration}
                      onValueChange={studio.setDuration}
                      label={STUDIO_COPY.controls.duration}
                    />
                  </fieldset>
                )}
              </PopoverContent>
            </Popover>
          )}
        </StudioCostFooter>
      </aside>
    </div>
  );
}

function Choices({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="mt-4">
      <legend className="mb-2 text-label text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}
function Choice({
  selected,
  disabled,
  onClick,
  children,
}: {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className="min-h-11 flex-auto aria-pressed:bg-brand/10 aria-pressed:text-brand"
    >
      {children}
    </Button>
  );
}
