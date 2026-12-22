"use client";

import { ComposerAspectMenu } from "./composer-aspect-menu";
import { ComposerAttachMenu } from "./composer-attach-menu";
import { ComposerDurationMenu } from "./composer-duration-menu";
import { ComposerModelMenu } from "./composer-model-menu";
import { ComposerResolutionMenu } from "./composer-resolution-menu";
import { ComposerSubmit } from "./composer-submit";
import type { ComposerProps } from "./types";

export function ComposerToolbar({ composer }: ComposerProps) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-1 px-0.5 pb-0.5 @lg:flex @lg:flex-wrap @lg:gap-1">
      {/* DOM order is the desktop order; mobile order puts the model first. */}
      <div className="order-2 justify-self-end flex min-w-0 items-center gap-1 @lg:order-none @lg:contents">
        <ComposerAttachMenu composer={composer} />
      </div>

      <span className="hidden h-3.5 w-px shrink-0 bg-surface-hover @lg:block" />

      <div className="order-1 flex w-full min-w-0 items-center gap-1 @lg:order-none @lg:contents">
        <ComposerModelMenu composer={composer} />
      </div>

      <span className="hidden @lg:block order-3 h-3.5 w-px shrink-0 bg-surface-hover @lg:order-none" />

      <div className="order-4 flex min-w-0 items-center gap-0 overflow-x-auto no-scrollbar @max-xl:[&_button]:px-1.5 @lg:order-none @lg:contents">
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

      <div className="order-5 ml-auto flex items-center gap-1 @lg:order-none @lg:contents">
        <ComposerSubmit />
      </div>
    </div>
  );
}
