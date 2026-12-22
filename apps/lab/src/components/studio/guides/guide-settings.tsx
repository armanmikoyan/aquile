import { CaretDownIcon, CheckIcon, CursorIcon } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { IMAGE_GUIDE } from "./guide-constants";
import type { GuideFrameProps } from "../types";

export function SettingsDemo({ frame, settings }: GuideFrameProps) {
  const current = Math.floor(frame / IMAGE_GUIDE.menuDuration);
  const phase = frame % IMAGE_GUIDE.menuDuration;
  const fields = IMAGE_GUIDE.settings.map(({ label, options }, index) => {
    const value = settings?.[index] || options[1];
    const alternatives = options.filter((option) => option !== value);
    return { label, options: [alternatives[0], value, alternatives[1]] };
  });
  const field = fields[current];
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
        "relative grid w-11/12 max-w-64 grid-cols-2 gap-x-2 gap-y-3 rounded-xl bg-surface p-3 shadow-floating motion-safe:transition-transform motion-safe:duration-500",
        !field && "scale-95",
      )}
    >
      {fields.map(({ label, options }, index) => {
        const active = current === index;
        const selected = current > index || (active && picked);
        return (
          <div key={label} className={cn("min-w-0 text-xs", index === 0 && "col-span-2")}>
            <span className={cn("text-muted-foreground", active && "text-brand")}>{label}</span>
            <div
              className={cn(
                "mt-1 flex h-9 items-center justify-between gap-1 rounded-lg bg-surface-inset px-2.5",
                active && open && "bg-surface-hover",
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
            "absolute inset-x-3 rounded-lg bg-surface-raised p-1 shadow-floating motion-safe:transition motion-safe:duration-200",
            model ? "top-19 origin-top" : "bottom-13 origin-bottom",
            !open && "scale-90 opacity-0",
          )}
        >
          {field.options.map((option, index) => (
            <div
              key={option}
              className={cn(
                "flex h-7 items-center gap-2 rounded-md px-2 text-xs",
                pointing && index === 1 && "bg-surface-hover text-brand",
              )}
            >
              {current === 1 && (
                <span className={cn("rounded-xs border", ["size-3", "h-3 w-4", "h-2.5 w-4.5"][index])} />
              )}
              <span className="truncate">{option}</span>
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
