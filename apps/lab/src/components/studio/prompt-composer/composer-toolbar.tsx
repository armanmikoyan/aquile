"use client";

import { ComposerAspectMenu } from "./composer-aspect-menu";
import { ComposerAttachMenu } from "./composer-attach-menu";
import { ComposerDurationMenu } from "./composer-duration-menu";
import { ComposerModeMenu } from "./composer-mode-switch";
import { ComposerModelMenu } from "./composer-model-menu";
import { ComposerResolutionMenu } from "./composer-resolution-menu";
import { ComposerSubmit } from "./composer-submit";
import type { ComposerProps } from "./types";

export function ComposerToolbar({ composer }: ComposerProps) {
  return (
    <div className="flex items-center lg:flex-wrap gap-1 @lg:px-0.5 @lg:pb-0.5">
      <div className="hidden lg:@lg:contents">
        <ComposerAttachMenu composer={composer} />
        <span className="h-3.5 w-px shrink-0 bg-surface-hover" />
      </div>
      <ComposerModeMenu mode={composer.mode} onSwitch={composer.switchMode} />
      <span aria-hidden className="h-3.5 w-px shrink-0 bg-surface-hover lg:hidden" />
      <ComposerModelMenu composer={composer} />
      <div className="hidden lg:@lg:contents @max-xl:[&_button]:px-1.5">
        <span className="h-3.5 w-px shrink-0 bg-surface-hover" />
        {composer.mode === "audio" ? null : (
          <>
            <ComposerAspectMenu composer={composer} />
            <span aria-hidden className="h-3.5 w-px shrink-0 bg-surface-hover" />
            <ComposerResolutionMenu composer={composer} />
            {composer.durationOptions.length > 0 ? (
              <span aria-hidden className="h-3.5 w-px shrink-0 bg-surface-hover" />
            ) : null}
          </>
        )}
        {composer.durationOptions.length > 0 ? (
          <ComposerDurationMenu composer={composer} />
        ) : (
          <span aria-hidden className="hidden @lg:block h-9 w-14 shrink-0" />
        )}
      </div>

      <ComposerSubmit />
    </div>
  );
}
