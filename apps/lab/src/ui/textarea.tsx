import * as React from "react";
import { cn } from "cn";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-lg bg-surface-inset px-2.5 py-2 text-xs transition-colors outline-none placeholder:text-muted-foreground caret-brand hover:bg-surface-raised focus:bg-surface-hover focus-visible:ring-0 disabled:cursor-not-allowed disabled:bg-surface-inset disabled:opacity-50 aria-invalid:text-danger",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
