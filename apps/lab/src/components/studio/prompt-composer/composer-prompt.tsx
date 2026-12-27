import { PromptEditor } from "../studio-prompt-field";
import { COMPOSER_COPY } from "./constants";
import type { ComposerProps } from "./types";

export function ComposerPrompt({ composer }: ComposerProps) {
  const { mode, prompt, setPrompt, inputs, attachments, attachmentTask, submit, max } = composer;
  return (
    <PromptEditor
      studio={{ mode, prompt, setPrompt, inputs, assets: attachments, presets: [], task: attachmentTask }}
      compactLabel={COMPOSER_COPY.promptLabel}
      hasReferences={max > 0}
      onSubmit={submit}
    />
  );
}
