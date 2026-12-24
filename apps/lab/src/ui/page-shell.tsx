import type { ComponentProps } from "react";
import { cn } from "cn";

export function PageShell({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("w-full px-page py-4 sm:py-5 lg:py-6", className)} {...props} />;
}
