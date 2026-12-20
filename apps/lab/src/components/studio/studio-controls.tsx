"use client";

import { StudioAspectField } from "./studio-aspect-field";
import { StudioCostFooter } from "./studio-cost-footer";
import { StudioDurationField } from "./studio-duration-field";
import { StudioTaskSelect } from "./studio-header";
import { StudioInputsField } from "./studio-inputs-field";
import { StudioModelField } from "./studio-model-field";
import { StudioPromptField } from "./studio-prompt-field";
import { StudioResolutionField } from "./studio-resolution-field";
import { cn } from "cn";
import type { StudioScopedProps } from "./types";

export function StudioControls({ studio }: StudioScopedProps) {
  const { taskFields } = studio;
  const promptAtBottom = taskFields.prompt;
  const prompt = taskFields.prompt ? <StudioPromptField studio={studio} /> : null;
  const showAspect = taskFields.aspect && studio.aspectOptions.length > 0;
  const showResolution = taskFields.resolution && studio.resolutionOptions.some((option) => option !== "Original");
  const hasShape = showAspect || showResolution;
  const pairedShape = showAspect && showResolution;

  return (
    <div className="flex w-full shrink-0 flex-col lg:mt-2 lg:mb-3 lg:ml-3 lg:w-90 lg:min-h-0">
      <StudioTaskSelect
        mode={studio.mode}
        task={studio.task}
        taskTabs={studio.taskTabs}
        onTaskChange={studio.setTask}
      />
      <aside className="flex min-h-0 flex-1 flex-col bg-surface lg:overflow-hidden lg:rounded-lg">
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {promptAtBottom ? null : prompt}
          <StudioInputsField studio={studio} />
          <StudioModelField studio={studio} />
          {hasShape ? (
            <div className={cn("mt-5 grid gap-3 [&>div]:mt-0", pairedShape && "grid-cols-2")}>
              {showAspect ? <StudioAspectField studio={studio} /> : null}
              {showResolution ? <StudioResolutionField studio={studio} /> : null}
            </div>
          ) : null}
          {taskFields.duration && studio.durationOptions.length > 0 ? <StudioDurationField studio={studio} /> : null}
          {promptAtBottom ? <div className="mt-5">{prompt}</div> : null}
        </div>
        <StudioCostFooter studio={studio} />
      </aside>
    </div>
  );
}
