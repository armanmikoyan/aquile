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
        "group/composer relative w-full rounded-2xl bg-surface/70 p-1.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07),0_1.5rem_5rem_-2rem_rgba(0,0,0,0.9)] backdrop-blur-2xl backdrop-brightness-88 backdrop-saturate-75",
        className,
      )}
    >
      <ComposerModeSwitch mode={composer.mode} onSwitch={composer.switchMode} />
      <ComposerPrompt composer={composer} />
      <ComposerAttachmentChip composer={composer} />
      <ComposerToolbar composer={composer} />
    </form>
  );
}
