"use client";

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

export function StudioControls({ studio }: StudioScopedProps) {
  const { taskFields } = studio;
  const showAspect = taskFields.aspect && studio.aspectOptions.length > 0;
  const showResolution = taskFields.resolution && studio.resolutionOptions.some((option) => option !== "Original");
  const showDuration = taskFields.duration && studio.durationOptions.length > 0;
  const settingsCount = Number(showAspect) + Number(showResolution) + Number(showDuration);

  return (
    <div className="flex w-full shrink-0 flex-col lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-2 lg:mb-4 lg:ml-4 lg:w-96 lg:min-h-0 xl:w-104">
      <StudioTaskSelect
        mode={studio.mode}
        task={studio.task}
        taskTabs={studio.taskTabs}
        onTaskChange={studio.setTask}
      />
      <aside className="flex min-h-0 flex-1 flex-col bg-surface lg:overflow-hidden lg:rounded-lg">
        <div className="relative isolate min-h-0 flex-1 space-y-3 p-3 sm:p-4 lg:space-y-4 lg:overflow-y-auto [&>div]:mt-0">
          <StudioModelField studio={studio} />
          {taskFields.prompt ? <StudioPromptField studio={studio} /> : null}
          <StudioInputsField studio={studio} />
          {settingsCount > 0 ? (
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
          ) : null}
        </div>
        <StudioCostFooter studio={studio} />
      </aside>
    </div>
  );
}
