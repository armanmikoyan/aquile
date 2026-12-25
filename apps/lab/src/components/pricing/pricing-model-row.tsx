"use client";

import { Link } from "@/components/link";
import { ModelLogo } from "@/components/model/model-logo";
import { formatUSDRate } from "@/lib/billing/money";
import { cn } from "cn";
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

export function PricingModelRow({
  row: { kind, model, resolution, rawResolution, unitPrice },
  isLast,
}: PricingModelRowProps) {
  return (
    <Link
      href={modelStudioHref(kind, model, rawResolution)}
      className="group relative grid grid-cols-[minmax(0,1fr)_40%] items-center bg-surface outline-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border after:content-[''] last:after:hidden focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-inset sm:grid-cols-[minmax(0,1fr)_14rem] xl:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="flex min-w-0 items-center gap-2.5 px-3 py-2.5 sm:px-4">
        <ModelLogo vendor={model.vendor} className="size-4.5 shrink-0" />
        <h3 className="min-w-0 wrap-anywhere text-xs sm:text-sm font-medium tracking-[-0.01em] underline-offset-4 group-hover:underline group-focus-visible:underline">
          {model.displayName}
          {resolution ? (
            <span className="font-normal text-muted-foreground">
              {" · "}
              {resolution}
            </span>
          ) : null}
        </h3>
      </div>

      <div
        className={cn(
          "flex h-full items-center justify-end gap-1.5 border-x border-border bg-surface-inset/70 px-3 py-2.5 text-right max-sm:flex-col max-sm:items-end max-sm:justify-center max-sm:gap-0 text-foreground sm:px-4",
          isLast && "rounded-b-2xl",
        )}
      >
        <span className="tabular-nums text-sm font-semibold">{formatUSDRate(unitPrice)}</span>
        <span className="text-xs font-normal text-muted-foreground">{UNIT_LABELS[model.unit]}</span>
      </div>
    </Link>
  );
}
