"use client";

import { useLayoutEffect, useRef } from "react";
import { Textarea } from "@/ui/textarea";
import { ComposerTypingHint } from "./composer-typing-hint";
import { COMPOSER_COPY } from "./constants";
import type { ComposerProps } from "./types";

export function ComposerPrompt({ composer: { prompt, setPrompt, submit, mode } }: ComposerProps) {
  const field = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    // Adopt anything typed into the server-rendered field before React took over.
    const input = field.current;
    if (input && input.value !== input.defaultValue) setPrompt(input.value);
  }, [setPrompt]);

  return (
    <div className="relative">
      <Textarea
        ref={field}
        placeholder=" "
        value={prompt}
        onChange={(event) => setPrompt(event.target.value)}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            submit();
          }
        }}
        className="peer min-h-11 h-11 @max-lg:min-h-9 @max-lg:h-9 @max-lg:py-1 @lg:max-lg:focus:h-20 @lg:lg:h-19.5 [@media(height<23rem)]:h-11 [@media(height<23rem)]:min-h-11 resize-none overflow-y-auto border-0 bg-transparent hover:bg-transparent focus:bg-transparent caret-brand px-3 py-2 text-sm lg:text-xs leading-relaxed shadow-none field-sizing-fixed placeholder:text-muted-foreground/80 focus-visible:ring-0"
        aria-label={COMPOSER_COPY.promptLabel}
      />
      {prompt.length === 0 ? <ComposerTypingHint mode={mode} /> : null}
    </div>
  );
}
