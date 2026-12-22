import type { ReactNode } from "react";
import { cn } from "cn";
import type { Icon as LucideIcon } from "@phosphor-icons/react";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex min-h-60 p-3 sm:min-h-80 flex-col items-center justify-center rounded-xl bg-surface text-center",
        className,
      )}
    >
      <Icon weight="bold" className="size-5 text-muted-foreground" />
      <p className="mt-3 text-sm font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
