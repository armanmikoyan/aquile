import * as React from "react";
import { cn } from "cn";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-lg bg-surface-inset px-2.5 py-1 text-xs transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-foreground placeholder:text-muted-foreground caret-brand hover:bg-surface-raised focus:bg-surface-hover focus-visible:ring-0 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-surface-inset disabled:opacity-50 aria-invalid:text-danger",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
