"use client";

import { Link } from "@/components/link";
import { ModelLogo } from "@/components/model/model-logo";
import { formatUSDRate } from "@/lib/billing/money";
import { PRICING_COPY } from "./constants";
import { modelStudioHref } from "./utils";
import type { PricingModelRowProps } from "./types";

const UNIT_LABELS: Record<import("@/lib/catalog/types").PriceUnit, string> = {
  per_second: PRICING_COPY.rates.perSecond,
  per_image: PRICING_COPY.rates.perImage,
  per_render: PRICING_COPY.rates.perRender,
  per_character: "/ character",
  per_byte: "/ UTF-8 byte",
};

export function PricingModelRow({ row: { kind, model, resolution, rawResolution, unitPrice } }: PricingModelRowProps) {
  return (
    <Link
      href={modelStudioHref(kind, model, rawResolution)}
      className="group relative col-span-full grid grid-cols-subgrid items-center bg-surface transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover outline-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border after:content-[''] last:after:hidden focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-inset"
    >
      <div className="flex min-w-0 items-center gap-2.5 px-3 py-2.5 sm:px-4">
        <ModelLogo vendor={model.vendor} className="size-5 shrink-0" />
        <h3 className="min-w-0 wrap-anywhere text-xs sm:text-sm font-medium tracking-[-0.01em]">
          {model.displayName}
          {resolution ? (
            <span className="font-normal text-muted-foreground">
              {" · "}
              {resolution}
            </span>
          ) : null}
        </h3>
      </div>

      <div className="flex h-full items-center justify-end gap-1.5 border-l border-border bg-surface-inset/70 transition-colors group-hover:bg-transparent group-focus-visible:bg-transparent px-3 py-2.5 text-right whitespace-nowrap max-sm:gap-1 max-sm:px-2 text-foreground sm:px-4">
        <span className="tabular-nums text-xs sm:text-sm font-semibold">{formatUSDRate(unitPrice)}</span>
        <span className="text-2xs sm:text-xs font-normal text-muted-foreground">{UNIT_LABELS[model.unit]}</span>
      </div>
    </Link>
  );
}
