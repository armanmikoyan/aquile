import { cn } from "cn";
import type { PaneHeaderProps } from "./types";

export function PaneHeader({ title, description, action, className }: PaneHeaderProps) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 border-b border-border px-3 py-3 sm:px-5 sm:py-4",
        className,
      )}
    >
      <div>
        <h2 className="section-title">{title}</h2>
        {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
