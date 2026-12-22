import { cn } from "cn";
import type { SectionHeaderProps } from "./types";

export function SectionHeader({ title, description, action, size = "default", className }: SectionHeaderProps) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <hgroup className="max-w-170">
        <h2
          className={cn(
            "font-bold leading-tight tracking-tight text-foreground",
            size === "display" ? "text-[1.5rem] sm:text-[1.75rem]" : "text-[1.0625rem] sm:text-[1.1875rem]",
          )}
        >
          {title}
        </h2>
        {description ? (
          <p className="mt-2 max-w-140 text-sm lg:text-xs leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </hgroup>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
