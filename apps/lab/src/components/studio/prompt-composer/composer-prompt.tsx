"use client";

import { useState } from "react";
import { Textarea } from "@/ui/textarea";
import { ComposerTypingHint } from "./composer-typing-hint";
import { COMPOSER_COPY } from "./constants";
import type { ComposerProps } from "./types";

export function ComposerPrompt({ composer: { prompt, setPrompt, submit, mode } }: ComposerProps) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="relative">
      <Textarea
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        value={prompt}
        onChange={(event) => setPrompt(event.target.value)}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            submit();
          }
        }}
        className="h-16 sm:h-19.5 resize-none overflow-y-auto border-0 bg-transparent hover:bg-transparent focus:bg-transparent caret-brand px-3 py-2 text-sm lg:text-xs leading-relaxed shadow-none field-sizing-fixed placeholder:text-muted-foreground/80 focus-visible:ring-0"
        aria-label={COMPOSER_COPY.promptLabel}
      />
      {!focused && prompt.length === 0 ? <ComposerTypingHint mode={mode} /> : null}
    </div>
  );
}
