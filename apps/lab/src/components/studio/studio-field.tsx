import type { StudioFieldProps } from "./types";

export const STUDIO_FIELD_TRIGGER =
  "w-full justify-between border border-border bg-surface-inset text-xs font-medium text-foreground hover:border-brand/30 hover:bg-surface-hover aria-expanded:border-brand/40 aria-expanded:bg-surface-hover";

export function StudioField({ label, icon, children }: StudioFieldProps) {
  return (
    <div className="min-w-0 space-y-2">
      <p className="flex items-center gap-1.5 field-label">
        {icon}
        {label}
      </p>
      {children}
    </div>
  );
}
