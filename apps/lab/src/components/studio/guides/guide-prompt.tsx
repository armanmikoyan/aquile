import { CaretDownIcon, CursorIcon, TextTIcon } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { IMAGE_GUIDE } from "./guide-constants";
import type { GuideFrameProps } from "../types";

function GuidePrompt({ frame, guide }: GuideFrameProps) {
  return (
    <>
      {guide.prompt.slice(0, Math.max(0, frame - 21))}
      <span
        className={cn(
          "ml-0.5 inline-block h-4 w-0.5 bg-brand align-middle",
          (frame < 21 || frame >= 78) && "invisible",
        )}
      />
    </>
  );
}

export function PromptDemo({ frame, guide }: GuideFrameProps) {
  const focused = frame >= 10 && frame < 182;
  return (
    <div
      className={cn(
        "relative w-5/6 motion-safe:transition-transform motion-safe:duration-700",
        !focused && !guide.references.length && "translate-y-12 scale-75",
      )}
    >
      <div
        aria-hidden
        className={cn(
          "absolute inset-x-0 bottom-full mb-4 grid grid-cols-2 gap-2 motion-safe:transition motion-safe:duration-500",
          focused && "-translate-y-8 opacity-0",
        )}
      >
        {IMAGE_GUIDE.settings.slice(1).map(({ label, options }) => (
          <div key={label} className="text-[0.8125rem] text-muted-foreground">
            {label}
            <div className="mt-1 flex items-center justify-between rounded-lg bg-surface-inset p-2 text-foreground">
              {options[0]}
              <CaretDownIcon />
            </div>
          </div>
        ))}
      </div>
      <div
        className={cn(
          "rounded-lg bg-surface-inset p-3 shadow-2xl motion-safe:transition",
          focused && frame >= 21 && "ring-1 ring-brand",
        )}
      >
        <div className="mb-2 flex items-center gap-2 text-[0.8125rem] text-muted-foreground">
          <TextTIcon className="text-brand" />
          {IMAGE_GUIDE.label}
        </div>
        <span className="sr-only">{guide.prompt}</span>
        <div aria-hidden className="min-h-20 text-sm leading-5">
          <GuidePrompt frame={frame} guide={guide} />
        </div>
      </div>
      <CursorIcon
        weight="fill"
        className={cn(
          "absolute left-6 top-12 size-6 drop-shadow-lg motion-safe:transition motion-safe:duration-500",
          frame < 10 && "translate-x-24 translate-y-8",
          frame > 22 && "opacity-0",
        )}
      />
    </div>
  );
}
