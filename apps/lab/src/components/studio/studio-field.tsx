import type { StudioFieldProps } from "./types";

// Explicit length keeps the class merger from treating our label size as a color.
export const STUDIO_FIELD_TRIGGER =
  "w-full justify-between bg-surface-inset text-(length:--text-label) leading-4.5 font-normal hover:bg-surface-hover";

export function StudioField({ label, icon, children }: StudioFieldProps) {
  return (
    <div className="min-w-0 space-y-2">
      <p className="flex items-center gap-1.5 text-label font-medium text-muted-foreground">
        {icon}
        {label}
      </p>
      {children}
    </div>
  );
}
