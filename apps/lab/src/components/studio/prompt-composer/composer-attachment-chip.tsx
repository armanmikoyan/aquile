import { XIcon } from "@phosphor-icons/react/ssr";
import { MediaPoster } from "@/components/media-poster";
import { COMPOSER_COPY } from "./constants";
import type { ComposerProps } from "./types";

export function ComposerAttachmentChip({ composer: { attachments, removeAttachment, inputs } }: ComposerProps) {
  if (!attachments.length) return null;
  return (
    <>
      <div className="flex gap-2 overflow-x-auto px-2 py-1.5">
        {attachments.map((asset) => (
          <div
            key={asset.id}
            title={asset.title}
            className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-surface-inset"
          >
            <MediaPoster item={asset} alt="" sizes="56px" />
            <span className="sr-only">{asset.title}</span>
            <button
              type="button"
              aria-label={COMPOSER_COPY.attach.remove}
              title={asset.title}
              onClick={() => removeAttachment(asset.id)}
              className="absolute top-0.5 right-0.5 grid size-6 cursor-pointer place-items-center rounded-full bg-media-scrim/65 text-media-foreground"
            >
              <XIcon className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
      {inputs.length !== attachments.length && (
        <p role="alert" className="px-2 text-xs text-danger">
          {COMPOSER_COPY.attach.wrongType}
        </p>
      )}
    </>
  );
}
