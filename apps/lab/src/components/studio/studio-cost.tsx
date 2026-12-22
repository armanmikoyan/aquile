import { CircleNotchIcon as LoaderCircle } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { formatUSD } from "@/lib/billing/money";
import { STUDIO_COPY } from "./constants";
import type { StudioCostProps } from "./types";

export function StudioCost({ cost: { total, pending } }: StudioCostProps) {
  if (total === null) return <span>Price unavailable</span>;

  return (
    <span aria-busy={pending} className="inline-flex items-center gap-1 align-middle">
      {pending ? (
        <span aria-hidden="true" className="inline-flex animate-in fade-in delay-150 duration-200 fill-mode-backwards">
          <LoaderCircle
            weight="bold"
            className="size-3 animate-spin text-muted-foreground motion-reduce:animate-none"
          />
        </span>
      ) : null}
      <span
        className={cn("tabular-nums font-normal transition-opacity duration-150", pending && "opacity-50 delay-150")}
      >
        {formatUSD(total)}
      </span>
      {pending ? <span className="sr-only">{STUDIO_COPY.controls.pricing}</span> : null}
    </span>
  );
}
