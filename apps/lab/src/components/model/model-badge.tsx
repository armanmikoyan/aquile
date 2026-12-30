import { cn } from "cn";

const badgeColors: Readonly<Record<string, string>> = {
  New: "bg-brand/12 text-brand",
  "Last used": "bg-[#192f37] text-brand",
  Top: "bg-success/12 text-success",
  Hot: "bg-heart/12 text-heart",
};

export function ModelBadge({ label }: { label: string }) {
  return (
    <span
      className={cn(
        "status-badge h-3.5 -translate-y-1 -skew-x-12 rounded-sm py-0 font-bold leading-none",
        badgeColors[label] ?? badgeColors.New,
      )}
    >
      {label}
    </span>
  );
}
