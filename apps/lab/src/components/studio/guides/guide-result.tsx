import Image from "next/image";
import { CursorIcon } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { STUDIO_COPY } from "../constants";
import { EDIT_GUIDE, IMAGE_GUIDE, REFERENCE_GUIDE } from "./guide-constants";
import type { GuideFrameProps } from "../types";
import { PromptDemo } from "./guide-prompt";
import { SettingsDemo } from "./guide-settings";
import { MentionText } from "./guide-references";

export function EditDemo({ frame, guide, settings }: GuideFrameProps) {
  const settingsFrame = Math.max(0, frame - EDIT_GUIDE.settingsStart);
  const promptStart = IMAGE_GUIDE.settings.length * IMAGE_GUIDE.menuDuration;
  const typing = settingsFrame >= promptStart;
  return (
    <>
      <div
        className={cn(
          "absolute inset-0 grid place-items-center motion-safe:transition motion-safe:duration-500",
          typing && "-translate-y-full opacity-0",
        )}
      >
        <SettingsDemo settings={settings} guide={guide} frame={settingsFrame} />
      </div>
      <div
        className={cn(
          "absolute inset-0 grid place-items-center motion-safe:transition motion-safe:duration-500",
          !typing && "translate-y-full opacity-0",
        )}
      >
        <PromptDemo guide={guide} frame={Math.max(0, settingsFrame - promptStart)} />
      </div>
    </>
  );
}

export function ResultDemo({ frame: tick, guide, settings }: GuideFrameProps) {
  const frame = Math.max(0, tick - guide.generateStart);
  const ready = frame >= 26;
  const pressing = frame >= 58 && frame < 61;
  const queued = frame >= 61;
  const reveal = frame >= 73;
  return (
    <>
      <Image
        src={guide.src}
        alt={guide.alt}
        unoptimized
        fill
        className={cn("object-cover motion-safe:transition motion-safe:duration-700", !reveal && "scale-110 opacity-0")}
      />
      <div
        aria-hidden
        className={cn(
          "relative w-5/6 max-w-64 origin-bottom rounded-xl bg-surface p-3 shadow-floating motion-safe:transition motion-safe:duration-700",
          ready && "-translate-y-14 scale-100 bg-transparent shadow-none",
          reveal && "opacity-0",
        )}
      >
        <div className={cn("motion-safe:transition-opacity motion-safe:duration-300", ready && "opacity-0")}>
          <div className="mb-2 flex justify-between gap-2 text-xs text-muted-foreground">
            {IMAGE_GUIDE.settings.map(({ label, options }, index) => (
              <span key={label} className="truncate">
                {settings?.[index] || options[1]}
              </span>
            ))}
          </div>
          <div className="mb-3 min-h-20 rounded-lg bg-surface-inset p-2.5 text-sm leading-5">
            {guide.references.map(({ src }) => (
              <Image
                key={src}
                src={src}
                alt=""
                width={36}
                height={27}
                unoptimized
                className="float-left mr-1.5 rounded-md"
              />
            ))}
            {guide === REFERENCE_GUIDE ? <MentionText frame={130} /> : guide.prompt}
          </div>
        </div>
        <div
          className={cn(
            "relative grid h-9 place-items-center rounded-lg bg-surface-hover text-xs font-medium text-foreground motion-safe:transition motion-safe:duration-150",
            pressing && "scale-95",
            queued && "bg-surface-inset text-muted-foreground",
          )}
        >
          {queued ? STUDIO_COPY.controls.queuing : STUDIO_COPY.controls.generate.image}
          <CursorIcon
            weight="fill"
            className={cn(
              "absolute right-1/4 top-5 size-6 text-foreground drop-shadow-lg motion-safe:transition motion-safe:ease-in-out",
              pressing || queued ? "motion-safe:duration-150" : "motion-safe:duration-700",
              frame < 42 && "-translate-x-16 -translate-y-16",
              (frame < 39 || queued) && "opacity-0",
              pressing && "scale-75",
            )}
          />
        </div>
      </div>
    </>
  );
}
