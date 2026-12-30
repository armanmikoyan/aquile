import type { FieldProps } from "./types";

export function SettingsField({ label, hint, htmlFor, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="field-label">
        {label}
      </label>
      {children}
      {hint ? <p className="mt-1.5 supporting-label">{hint}</p> : null}
    </div>
  );
}
