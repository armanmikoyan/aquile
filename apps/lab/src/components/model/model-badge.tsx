import { cn } from "cn";

const badgeColors: Readonly<Record<string, string>> = {
  New: "bg-brand/12 text-brand",
  Top: "bg-success/12 text-success",
  Hot: "bg-heart/12 text-heart",
};

export function ModelBadge({ label }: { label: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-3.5 shrink-0 -translate-y-1 -skew-x-12 items-center rounded-sm px-1.5 text-3xs font-bold leading-none uppercase",
        badgeColors[label] ?? badgeColors.New,
      )}
    >
      {label}
    </span>
  );
}
