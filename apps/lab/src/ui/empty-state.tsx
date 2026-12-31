import type { ReactNode } from "react";
import { cn } from "cn";
import type { Icon } from "@phosphor-icons/react";

type EmptyStateProps = {
  title: string;
  compact?: boolean;
  description?: string;
  action?: ReactNode;
  className?: string;
} & ({ icon: Icon; illustration?: never } | { illustration: ReactNode; icon?: never });

export function EmptyState({
  icon: Icon,
  illustration,
  title,
  description,
  action,
  className,
  compact,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl bg-surface px-4 py-6 text-center sm:min-h-64 sm:py-8",
        className,
      )}
    >
      {Icon ? <Icon aria-hidden weight="duotone" className="size-12 text-brand" /> : illustration}
      <h2 className={cn("mt-3 text-balance", compact ? "card-title" : "section-title")}>{title}</h2>
      {description && (
        <p className={cn("mt-1.5 max-w-md text-balance", compact ? "detail-text" : "description-text")}>
          {description}
        </p>
      )}
      {action ? <div className="mt-4 max-w-full">{action}</div> : null}
    </div>
  );
}
