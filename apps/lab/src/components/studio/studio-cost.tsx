import { Skeleton } from "@/ui/skeleton";
import { formatUSD } from "@/lib/billing/money";
import { STUDIO_COPY } from "./constants";
import type { StudioCostProps } from "./types";

export function StudioCost({ cost: { total, pending } }: StudioCostProps) {
  if (pending)
    return (
      <span aria-busy="true" className="inline-flex items-center">
        <Skeleton className="h-3 w-9 rounded" />
        <span className="sr-only">{STUDIO_COPY.controls.pricing}</span>
      </span>
    );
  if (total === null)
    return (
      <span title="Price unavailable" aria-label="Price unavailable">
        —
      </span>
    );
  return <span className="tabular-nums font-normal">{formatUSD(total)}</span>;
}
