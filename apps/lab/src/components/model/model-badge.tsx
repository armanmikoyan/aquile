export function ModelBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex shrink-0 -skew-x-12 items-center rounded-sm bg-brand/12 px-1.5 py-0.5 text-2xs font-bold leading-none text-brand uppercase">
      {label}
    </span>
  );
}
