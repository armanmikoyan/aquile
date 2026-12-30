import type { StudioFieldProps } from "./types";

export const STUDIO_FIELD_TRIGGER =
  "w-full justify-between bg-surface-inset text-xs max-lg:text-xs font-normal hover:bg-surface-hover";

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
