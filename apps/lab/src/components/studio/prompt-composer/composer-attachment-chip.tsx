"use client";

import { PaperclipIcon as Paperclip, XIcon as X } from "@phosphor-icons/react/ssr";
import { COMPOSER_COPY } from "./constants";
import type { ComposerProps } from "./types";

export function ComposerAttachmentChip({
  composer: { attachment, setAttachment, attaching, attachError },
}: ComposerProps) {
  if (!attachment && !attaching && !attachError) return null;

  return (
    <>
      {attachment ? (
        <div className="mx-2 mb-1.5 flex w-fit max-w-[calc(100%-1rem)] items-center gap-2 rounded-lg border border-transparent bg-surface-inset px-2 py-1.5">
          <Paperclip weight="bold" className="size-3 shrink-0 text-muted-foreground" />
          <span className="truncate text-xs text-foreground">{attachment.name}</span>
          <button
            type="button"
            onClick={() => setAttachment(null)}
            className="text-muted-foreground transition-colors hover:text-foreground"
            aria-label={COMPOSER_COPY.attach.remove}
          >
            <X weight="bold" className="size-3" />
          </button>
        </div>
      ) : null}
      {attaching ? (
        <p role="status" className="mx-2 mb-1.5 text-xs text-muted-foreground">
          {COMPOSER_COPY.attach.uploading}
        </p>
      ) : null}
      {attachError ? (
        <p role="alert" className="mx-2 mb-1.5 text-xs leading-relaxed text-destructive">
          {attachError}
        </p>
      ) : null}
    </>
  );
}
