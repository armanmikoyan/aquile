import type { StudioFieldProps } from "./types";

export function StudioField({ label, icon, children }: StudioFieldProps) {
  return (
    <div className="mt-5">
      <p className="flex items-center gap-1.5 max-lg:[&>svg]:size-4.5 text-label font-medium text-muted-foreground">
        {icon}
        {label}
      </p>
      {children}
    </div>
  );
}
