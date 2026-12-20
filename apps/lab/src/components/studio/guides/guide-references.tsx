import Image from "next/image";
import { CursorIcon, ImageSquareIcon } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { EDIT_GUIDE, IMAGE_GUIDE, REFERENCE_GUIDE } from "./guide-constants";
import type { GuideFrameProps } from "../types";

export function DropDemo({ frame }: GuideFrameProps) {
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

export function ReferencesDemo({ frame }: GuideFrameProps) {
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

export function MentionText({ frame }: Pick<GuideFrameProps, "frame">) {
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

export function MentionDemo({ frame }: Pick<GuideFrameProps, "frame">) {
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
