"use client";

import { cn } from "cn";
import { CaretDownIcon as ChevronDown } from "@phosphor-icons/react/ssr";
import { ModelLogo } from "@/components/model/model-logo";
import { ModelPicker } from "@/components/model/model-picker";
import { Button } from "@/ui/button";
import { COMPOSER_PICKER_CLASS } from "./constants";
import type { ComposerProps } from "./types";

export function ComposerModelMenu({ composer: { modelLabel, selectedModel, setModel, activeModels } }: ComposerProps) {
  return (
    <div className="min-w-0 max-w-full">
      <ModelPicker models={activeModels} value={selectedModel?.id ?? ""} onChange={setModel} side="top" align="center">
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className={cn(COMPOSER_PICKER_CLASS, "max-w-full lg:gap-1.5 h-auto min-h-control py-1")}
        >
          <ModelLogo vendor={selectedModel?.vendor ?? null} />
          <span className="min-w-0 whitespace-normal wrap-anywhere text-left" title={modelLabel}>
            {modelLabel}
          </span>
          <ChevronDown weight="bold" className="size-3 shrink-0 text-muted-foreground" />
        </Button>
      </ModelPicker>
    </div>
  );
}
