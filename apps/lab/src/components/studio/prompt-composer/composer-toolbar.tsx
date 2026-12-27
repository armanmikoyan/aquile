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
      <ComposerAttachMenu key={composer.user?.id ?? "guest"} composer={composer} />
      {composer.attachmentKinds.length > 0 && <Divider />}
      <ComposerModeMenu mode={composer.mode} onSwitch={composer.switchMode} />
      <span aria-hidden className="h-3.5 w-px shrink-0 bg-surface-hover lg:hidden" />
      <ComposerModelMenu composer={composer} />
      <div className="hidden lg:@lg:contents @max-xl:[&_button]:px-1.5">
        {composer.mode !== "audio" && (
          <>
            <Divider />
            <ComposerAspectMenu composer={composer} />
            {composer.resolutionOptions.length > 0 && (
              <>
                <Divider />
                <ComposerResolutionMenu composer={composer} />
              </>
            )}
          </>
        )}
        {composer.durationOptions.length > 0 && (
          <>
            <Divider />
            <ComposerDurationMenu composer={composer} />
          </>
        )}
      </div>

      <ComposerSubmit />
    </div>
  );
}

function Divider() {
  return <span aria-hidden className="h-3.5 w-px shrink-0 bg-surface-hover" />;
}
