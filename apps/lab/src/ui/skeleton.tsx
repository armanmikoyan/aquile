import type { ComponentPropsWithoutRef } from "react";
import { cn } from "cn";

export function Skeleton({ className, ...props }: ComponentPropsWithoutRef<"span">) {
  return <span {...props} aria-hidden="true" className={cn("relative block skeleton-pulse", className)} />;
}
