import { cn } from "cn";
import { STUDIO_COPY } from "./constants";

export function StudioFieldBadge({
  required,
  missing = false,
  className,
}: {
  required: boolean;
  missing?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "status-badge",
        missing ? "bg-danger/15 text-danger" : "bg-surface-inset text-muted-foreground",
        className,
      )}
    >
      {required ? STUDIO_COPY.controls.required : STUDIO_COPY.controls.optional}
    </span>
  );
}
