"use client";

import { CpuIcon as Cpu, CaretDownIcon as ChevronDown } from "@phosphor-icons/react/ssr";
import { ModelLogo } from "@/components/model/model-logo";
import { ModelPicker } from "@/components/model/model-picker";
import { Button } from "@/ui/button";
import { STUDIO_COPY } from "./constants";
import { StudioField } from "./studio-field";
import type { StudioScopedProps } from "./types";
import { supportsModelTask } from "@/lib/catalog/options";

export function StudioModelField({
  studio,
}: StudioScopedProps<"activeModels" | "selectedModel" | "setModel" | "task" | "taskLabel">) {
  const model = studio.selectedModel;
  const task = studio.task;
  const isUnavailable = (option: (typeof studio.activeModels)[number]) =>
    Boolean(task && !supportsModelTask(option, task));

  return (
    <StudioField label={STUDIO_COPY.controls.model} icon={<Cpu weight="bold" className="size-3.5" />}>
      <ModelPicker
        variant="detailed"
        models={studio.activeModels}
        value={model.id}
        isUnavailable={isUnavailable}
        unavailableTooltip={() =>
          studio.taskLabel ? `This model can't perform ${studio.taskLabel}.` : "This model can't perform this task."
        }
        onChange={studio.setModel}
      >
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="mt-2 w-full justify-between bg-surface-inset font-normal hover:bg-surface-hover"
        >
          <span className="flex min-w-0 items-center gap-2">
            <ModelLogo vendor={model.vendor} />
            <span className="truncate">{model.displayName}</span>
          </span>
          <ChevronDown weight="bold" className="size-3.5 text-muted-foreground/80" />
        </Button>
      </ModelPicker>
    </StudioField>
  );
}
