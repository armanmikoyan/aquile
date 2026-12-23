"use client";

import { cn } from "cn";
import type { PromptComposerProps } from "./types";
import { ComposerAttachmentChip } from "./composer-attachment-chip";
import { ComposerModeSwitch } from "./composer-mode-switch";
import { ComposerPrompt } from "./composer-prompt";
import { ComposerToolbar } from "./composer-toolbar";
import { usePromptComposer } from "./hooks";

export function PromptComposer({ className, models = [] }: PromptComposerProps) {
  const composer = usePromptComposer(models);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        composer.submit();
      }}
      className={cn(
        "group/composer @container relative w-full rounded-2xl bg-surface/95 p-1 lg:p-1.5 shadow-overlay has-[textarea:focus]:bg-surface-inset transition-colors backdrop-blur-2xl backdrop-brightness-88 backdrop-saturate-75",
        className,
      )}
    >
      <ComposerModeSwitch mode={composer.mode} onSwitch={composer.switchMode} />
      <div className="flex flex-wrap items-center @lg:block">
        <ComposerPrompt composer={composer} />
        <div className="order-last basis-full empty:hidden">
          <ComposerAttachmentChip composer={composer} />
        </div>
        <ComposerToolbar composer={composer} />
      </div>
    </form>
  );
}
