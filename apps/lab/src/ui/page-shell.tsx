import type { ComponentProps } from "react";
import { cn } from "cn";

export function PageShell({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("w-full px-3 py-4 sm:px-5 sm:py-7", className)} {...props} />;
}
