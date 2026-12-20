import { memo } from "react";
import Image from "next/image";
import {
  CaretDownIcon,
  CheckIcon,
  CursorIcon,
  ImageSquareIcon,
  PauseIcon,
  PlayIcon,
  TextTIcon,
} from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { EDIT_GUIDE, IMAGE_GUIDE, STUDIO_COPY, IMAGE_TASK_GUIDES, REFERENCE_GUIDE } from "./constants";
import { useImageGuide } from "./hooks";
import type { GuideFrameProps, StudioImageGuideProps } from "./types";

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

function PromptDemo({ frame, guide }: GuideFrameProps) {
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

function SettingsDemo({ frame }: GuideFrameProps) {
  const current = Math.floor(frame / IMAGE_GUIDE.menuDuration);
  const phase = frame % IMAGE_GUIDE.menuDuration;
  const field = IMAGE_GUIDE.settings[current];
  const open = field && phase >= 10 && phase < 34;
  const pointing = open && phase >= 21;
  // Keep the pointer on the chosen row until the menu closes, then aim
  // directly at the next trigger with one translation for both axes.
  const leaving = phase >= 34;
  const target = Math.min(current + Number(leaving), IMAGE_GUIDE.settings.length);
  const movingToRow = !leaving && phase >= (current === 1 ? 15 : 14);
  const picked = phase >= IMAGE_GUIDE.pickAt;
  const model = current === 0;

  return (
    <div
      aria-hidden
      className={cn(
        "relative grid w-11/12 max-w-64 grid-cols-2 gap-x-2 gap-y-3 rounded-xl bg-surface p-3 shadow-2xl motion-safe:transition-transform motion-safe:duration-500",
        !field && "scale-95",
      )}
    >
      {IMAGE_GUIDE.settings.map(({ label, options }, index) => {
        const active = current === index;
        const selected = current > index || (active && picked);
        return (
          <div key={label} className={cn("min-w-0 text-[0.8125rem]", index === 0 && "col-span-2")}>
            <span className={cn("text-muted-foreground", active && "text-brand")}>{label}</span>
            <div
              className={cn(
                "mt-1 flex h-9 items-center justify-between gap-1 rounded-lg bg-surface-inset px-2.5",
                active && open && "ring-1 ring-brand",
              )}
            >
              <span className="truncate">{options[selected ? 1 : 0]}</span>
              <CaretDownIcon
                className={cn("shrink-0 motion-safe:transition-transform", active && open && "rotate-180")}
              />
            </div>
          </div>
        );
      })}
      {field && (
        <div
          className={cn(
            "absolute inset-x-3 rounded-lg bg-surface-inset p-1 shadow-2xl motion-safe:transition motion-safe:duration-200",
            model ? "top-19 origin-top" : "bottom-13 origin-bottom",
            !open && "scale-90 opacity-0",
          )}
        >
          {field.options.map((option, index) => (
            <div
              key={option}
              className={cn(
                "flex h-7 items-center gap-2 rounded-md px-2 text-[0.8125rem]",
                pointing && index === 1 && "bg-surface-hover text-brand",
              )}
            >
              {current === 1 && (
                <span className={cn("rounded-xs border", ["size-3", "h-3 w-4", "h-2.5 w-4.5"][index])} />
              )}
              {option}
              {index === (picked ? 1 : 0) && <CheckIcon weight="bold" className="ml-auto size-4 text-brand" />}
            </div>
          ))}
        </div>
      )}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 top-14 motion-safe:transition-transform motion-safe:ease-in-out",
          movingToRow ? "motion-safe:duration-500" : "motion-safe:duration-700",
          movingToRow
            ? ["-translate-x-1/4 translate-y-16", "-translate-x-3/5", "-translate-x-1/2"][target]
            : ["", "-translate-x-1/2 translate-y-18", "-translate-x-1 translate-y-18", "-translate-x-1/2"][target],
        )}
      >
        <CursorIcon
          weight="fill"
          className={cn(
            "absolute right-5 size-6 drop-shadow-lg motion-safe:transition motion-safe:duration-150",
            (phase === 9 || phase === 10 || phase === IMAGE_GUIDE.pickAt || phase === IMAGE_GUIDE.pickAt + 1) &&
              "scale-75",
            (target === 3 || frame < 2) && "opacity-0",
          )}
        />
      </div>
    </div>
  );
}

function DropDemo({ frame }: GuideFrameProps) {
  const moving = frame >= 14;
  const dropped = frame >= 33;
  return (
    <div
      className={cn(
        "relative grid aspect-4/3 w-2/3 max-w-52 place-items-center rounded-xl border border-dashed bg-surface-inset motion-safe:transition-colors",
        moving && !dropped ? "border-brand text-brand" : "border-border text-muted-foreground",
      )}
    >
      <div
        aria-hidden
        className={cn(
          "grid justify-items-center gap-2 text-[0.8125rem] motion-safe:transition-opacity",
          dropped && "opacity-0",
        )}
      >
        <ImageSquareIcon className="size-7" />
        {EDIT_GUIDE.drop}
      </div>
      <div
        className={cn(
          "absolute inset-0 motion-safe:transition-transform motion-safe:duration-1000 motion-safe:ease-in-out",
          !moving && "translate-x-2/5 translate-y-2/5",
        )}
      >
        <div
          className={cn(
            "absolute inset-0 overflow-hidden rounded-lg bg-surface-raised shadow-2xl motion-safe:transition-transform motion-safe:duration-300",
            !dropped && "scale-50",
          )}
        >
          <Image src={IMAGE_GUIDE.src} alt={IMAGE_GUIDE.alt} fill unoptimized className="object-cover" />
        </div>
        <CursorIcon
          weight="fill"
          className={cn(
            "absolute left-1/2 top-1/2 size-6 drop-shadow-lg motion-safe:transition motion-safe:duration-500",
            frame < 4 && "translate-x-8 translate-y-6",
            frame >= 12 && !dropped && "scale-90",
            frame >= 38 && "translate-x-10 translate-y-6 opacity-0",
          )}
        />
      </div>
    </div>
  );
}

function ReferencesDemo({ frame }: GuideFrameProps) {
  const first = frame >= 6;
  const second = frame >= 40;
  const next = frame >= 23;
  return (
    <div
      className={cn(
        "relative h-44 w-11/12 max-w-64 motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-in-out",
        frame >= 64 && "translate-y-10",
      )}
    >
      <div className="grid grid-cols-2 gap-2">
        {REFERENCE_GUIDE.references.map(({ src, alt }, index) => {
          const moving = index === 0 ? first : second;
          const dropped = frame >= (index === 0 ? 19 : 57);
          return (
            <div key={src} className="relative h-24">
              {!dropped && (
                <div
                  aria-hidden
                  className={cn(
                    "absolute inset-0 grid place-items-center rounded-lg border border-dashed bg-surface-inset text-muted-foreground motion-safe:transition-colors",
                    moving ? "border-brand text-brand" : "border-border",
                  )}
                >
                  <ImageSquareIcon className="size-6" />
                </div>
              )}
              <div
                className={cn(
                  "absolute inset-0 motion-safe:transition-transform motion-safe:ease-in-out",
                  index === 0 ? "motion-safe:duration-700" : "motion-safe:duration-1000",
                  !moving && "translate-y-23",
                  !moving && (index === 0 ? "translate-x-[calc(50%+0.25rem)]" : "-translate-x-[calc(50%+0.25rem)]"),
                  index === 1 && !next && "invisible",
                )}
              >
                <div
                  className={cn(
                    "relative size-full overflow-hidden rounded-lg bg-surface-raised shadow-2xl motion-safe:transition-transform motion-safe:duration-300",
                    dropped ? "scale-100" : "scale-60",
                  )}
                >
                  <Image src={src} alt={alt} fill unoptimized className="object-cover" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div
        aria-hidden
        className={cn(
          "absolute inset-x-0 top-12 motion-safe:transition-transform motion-safe:ease-in-out",
          next ? "motion-safe:duration-1000" : "motion-safe:duration-700",
          second
            ? "translate-x-[calc(25%+0.125rem)]"
            : first && !next
              ? "-translate-x-[calc(25%+0.125rem)]"
              : "translate-y-23",
        )}
      >
        <CursorIcon
          weight="fill"
          className={cn(
            "absolute left-1/2 size-6 drop-shadow-lg motion-safe:transition motion-safe:duration-300",
            frame < 2 && "translate-x-8 translate-y-5",
            frame >= 60 && "translate-x-6 translate-y-6 opacity-0",
          )}
        />
      </div>
    </div>
  );
}

function MentionText({ frame }: Pick<GuideFrameProps, "frame">) {
  const [first, second] = REFERENCE_GUIDE.mentions;
  const [before, between, after] = REFERENCE_GUIDE.prompt.split(/@Image \d+/);
  return (
    <>
      {before.slice(0, Math.max(0, before.length + 1 + frame - first.open))}
      {frame >= first.open && (
        <span className="whitespace-nowrap text-brand-secondary">
          {frame < first.select ? "@" : REFERENCE_GUIDE.labels[0]}
        </span>
      )}
      {between.slice(0, Math.max(0, between.length + 1 + frame - second.open))}
      {frame >= second.open && (
        <span className="whitespace-nowrap text-brand-secondary">
          {frame < second.select ? "@" : REFERENCE_GUIDE.labels[1]}
        </span>
      )}
      {after.slice(0, Math.max(0, frame - second.select - 2))}
    </>
  );
}

function MentionDemo({ frame }: Pick<GuideFrameProps, "frame">) {
  const second = frame >= REFERENCE_GUIDE.mentions[1].open;
  const active = REFERENCE_GUIDE.mentions[Number(second)];
  const phase = frame - active.open;
  const open = phase >= 0 && frame < active.select;
  const hover = phase >= (second ? 14 : 9);
  return (
    <div className="relative w-11/12 max-w-64">
      <span className="sr-only">{REFERENCE_GUIDE.prompt}</span>
      <div
        aria-hidden
        className={cn(
          "relative rounded-lg bg-surface-inset p-3 text-sm leading-5 shadow-2xl motion-safe:transition-transform motion-safe:duration-300",
          open && (second ? "-translate-y-14" : "-translate-y-9"),
        )}
      >
        <div className="min-h-16">
          <MentionText frame={frame} />
          <span className={cn("ml-0.5 inline-block h-4 w-0.5 bg-brand align-middle", frame > 122 && "invisible")} />
        </div>
        <div
          className={cn(
            "absolute inset-x-0 top-full mt-1 origin-top rounded-lg bg-surface-inset p-1 shadow-2xl motion-safe:transition motion-safe:duration-200",
            !open && "scale-95 opacity-0",
          )}
        >
          <div className="px-2 text-[0.8125rem] text-muted-foreground">{REFERENCE_GUIDE.picker}</div>
          {REFERENCE_GUIDE.references.slice(0, frame >= 57 ? 2 : 1).map(({ src }, index) => (
            <div
              key={src}
              className={cn(
                "flex h-10 items-center gap-2 rounded-md px-2 font-mono text-[0.8125rem]",
                hover && index === Number(second) && "bg-surface-hover text-brand",
              )}
            >
              <Image src={src} alt="" width={32} height={24} unoptimized className="rounded-md" />
              {REFERENCE_GUIDE.labels[index]}
            </div>
          ))}
          <CursorIcon
            weight="fill"
            className={cn(
              "absolute right-6 top-10 size-6 drop-shadow-lg motion-safe:transition motion-safe:ease-in-out",
              second ? "motion-safe:duration-500" : "motion-safe:duration-300",
              phase < (second ? 6 : 3)
                ? "-translate-y-14 opacity-0"
                : second
                  ? "-translate-x-8 translate-y-10"
                  : "-translate-x-6",
              frame >= active.select - 4 && "scale-75",
            )}
          />
        </div>
      </div>
    </div>
  );
}

function EditDemo({ frame, guide }: GuideFrameProps) {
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
        <SettingsDemo guide={guide} frame={settingsFrame} />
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

function ResultDemo({ frame: tick, guide }: GuideFrameProps) {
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
          "relative w-5/6 max-w-64 origin-bottom rounded-xl bg-surface p-3 shadow-2xl motion-safe:transition motion-safe:duration-700",
          ready && "-translate-y-14 scale-125 bg-transparent shadow-none",
          reveal && "opacity-0",
        )}
      >
        <div className={cn("motion-safe:transition-opacity motion-safe:duration-300", ready && "opacity-0")}>
          <div className="mb-2 flex justify-between gap-2 text-[0.8125rem] text-muted-foreground">
            {IMAGE_GUIDE.settings.map(({ label, options }) => (
              <span key={label} className="truncate">
                {options[1]}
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
            "relative grid h-10 place-items-center rounded-lg bg-brand text-sm font-medium text-brand-foreground motion-safe:transition motion-safe:duration-150",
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

export const StudioImageGuide = memo(function StudioImageGuide({ title, task }: StudioImageGuideProps) {
  const guide = IMAGE_TASK_GUIDES[task];
  const { stage, paused, reduced, toggle, frame } = useImageGuide(guide.duration);
  const Playback = paused ? PlayIcon : PauseIcon;
  return (
    <section ref={stage} className="@container mx-auto max-w-5xl rounded-lg bg-surface px-3 py-8 sm:px-6">
      <div className="relative mb-6 text-center">
        <h2 className="text-lg font-medium">{title}</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{guide.body}</p>
        {!reduced && (
          <button
            type="button"
            onClick={toggle}
            aria-label={paused ? IMAGE_GUIDE.play : IMAGE_GUIDE.pause}
            className="absolute -top-1 right-0 grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Playback weight="fill" className="size-4" />
          </button>
        )}
      </div>
      <ol className="grid gap-6 @2xl:grid-cols-3 @2xl:gap-4">
        {guide.steps.map(({ art, title: heading, detail }, index) => {
          const Demo = {
            references: ReferencesDemo,
            mentions: MentionDemo,
            drop: DropDemo,
            edit: EditDemo,
            prompt: PromptDemo,
            frame: SettingsDemo,
            result: ResultDemo,
          }[art];
          return (
            <li key={art} className="mx-auto w-full max-w-sm">
              <div className="relative isolate grid aspect-4/3 min-h-52 place-items-center overflow-hidden rounded-xl bg-background">
                <Demo guide={guide} frame={frame} />
              </div>
              <h3 className="mt-4 flex items-center gap-2 text-sm font-medium">
                <span className="font-mono text-brand">0{index + 1}</span>
                {heading}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
});
