import { cn } from "cn";
import type { SectionHeaderProps } from "./types";

export function SectionHeader({ title, description, action, size = "default", className }: SectionHeaderProps) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <hgroup className="max-w-170">
        <h2 className={size === "display" ? "page-title text-brand" : "section-title"}>{title}</h2>
        {description ? (
          <p
            className={cn(
              "mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm",
              size !== "display" && "max-w-140",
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
