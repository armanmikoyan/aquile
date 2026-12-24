import { cn } from "cn";
import type { PageHeaderProps } from "./types";

export function PageHeader({ title, description, action, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 sm:gap-5 sm:border-b sm:border-border sm:pb-4 lg:pb-6 sm:items-end",
        className,
      )}
    >
      <div>
        <h1 className="text-2xl leading-[1.15] tracking-[-0.045em] text-foreground sm:text-3xl lg:text-[2.5rem]">
          {title}
        </h1>
        {description ? (
          <p className="sr-only sm:not-sr-only sm:mt-2.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
