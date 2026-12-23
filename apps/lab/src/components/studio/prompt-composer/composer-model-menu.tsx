"use client";

import { Link } from "@/components/link";
import { ArrowRightIcon as ArrowRight, CaretDownIcon as ChevronDown } from "@phosphor-icons/react/ssr";
import { ModelLogo } from "@/components/model/model-logo";
import { ModelPicker } from "@/components/model/model-picker";
import { Button } from "@/ui/button";
import { COMPOSER_COPY } from "./constants";
import type { ComposerProps } from "./types";

export function ComposerModelMenu({ composer: { modelLabel, selectedModel, setModel, activeModels } }: ComposerProps) {
  return (
    <div className="min-w-0 shrink-0">
      <ModelPicker
        models={activeModels}
        value={selectedModel?.id ?? ""}
        onChange={setModel}
        side="top"
        align="center"
        footer={
          <Link
            href="/pricing"
            className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            {COMPOSER_COPY.compareModels}
            <ArrowRight weight="bold" className="size-3.5" />
          </Link>
        }
      >
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="@max-lg:text-xs @max-lg:max-w-36 @max-lg:gap-1 @max-lg:h-11 @max-lg:px-2 max-w-43 gap-1.5 font-medium text-foreground/80 hover:bg-surface-hover hover:text-foreground"
        >
          <ModelLogo vendor={selectedModel?.vendor ?? null} />
          <span className="min-w-0 truncate" title={modelLabel}>
            {modelLabel}
          </span>
          <ChevronDown weight="bold" className="size-3 shrink-0 text-muted-foreground" />
        </Button>
      </ModelPicker>
    </div>
  );
}
