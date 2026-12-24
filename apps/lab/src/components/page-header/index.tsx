import { cn } from "cn";
import type { PageHeaderProps } from "./types";

export function PageHeader({ title, description, action, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 sm:gap-5 sm:border-b sm:border-border sm:pb-4 sm:items-end",
        className,
      )}
    >
      <div>
        <h1 className="text-page leading-tight tracking-tight text-foreground">{title}</h1>
        {description ? (
          <p className="sr-only md:not-sr-only md:mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
