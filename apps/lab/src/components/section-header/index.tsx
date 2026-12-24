import { cn } from "cn";
import type { SectionHeaderProps } from "./types";

export function SectionHeader({ title, description, action, size = "default", className }: SectionHeaderProps) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <hgroup className="max-w-170">
        <h2
          className={cn(
            "font-semibold leading-tight tracking-tight",
            size === "display"
              ? "text-2xl text-brand sm:text-4xl lg:text-5xl"
              : "text-[1.0625rem] text-foreground sm:text-[1.1875rem]",
          )}
        >
          {title}
        </h2>
        {description ? (
          <p
            className={cn(
              "mt-2 text-muted-foreground",
              size === "display" ? "text-xs sm:text-lg" : "max-w-140 text-xs sm:text-sm lg:text-xs",
              "leading-relaxed",
            )}
          >
            {description}
          </p>
        ) : null}
      </hgroup>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
