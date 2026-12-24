"use client";

import { useState } from "react";
import { Link } from "@/components/link";
import {
  ArrowUpRightIcon as ArrowUpRight,
  ArrowsDownUpIcon as ArrowsDownUp,
  CaretDownIcon as CaretDown,
  CheckIcon as Check,
} from "@phosphor-icons/react/ssr";
import { SectionHeader } from "@/components/section-header";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { MODEL_FILTERS, PRICING_COPY, RATE_PAGE_SIZE, RATE_SORTS } from "./constants";
import { usePricingModels } from "./hooks";
import { PricingModelRow } from "./pricing-model-row";
import { buildModelRateRows, orderModelsForRates } from "./utils";
import type { ModelFilter, PricingModelsProps, RateSort } from "./types";

export function PricingModelRates({ models = [] }: PricingModelsProps) {
  const [filter, setFilter] = useState<ModelFilter>("video");
  const [sort, setSort] = useState<RateSort>("featured");
  const [visibleCount, setVisibleCount] = useState(RATE_PAGE_SIZE);
  const { videoModels, imageModels, audioModels } = usePricingModels(models);
  const filteredModels = filter === "video" ? videoModels : filter === "image" ? imageModels : audioModels;
  const orderedModels = orderModelsForRates(filteredModels, filter, sort);
  const visibleModels = orderedModels.slice(0, visibleCount);
  const remaining = orderedModels.length - visibleModels.length;
  const visible = buildModelRateRows(visibleModels, filter, sort);
  const activeSort = RATE_SORTS.find((option) => option.value === sort) ?? RATE_SORTS[0]!;
  const handleFilterChange = (next: ModelFilter) => {
    setFilter(next);
    setVisibleCount(RATE_PAGE_SIZE);
  };
  const handleSortChange = (next: string) => {
    setSort(next as RateSort);
    setVisibleCount(RATE_PAGE_SIZE);
  };

  return (
    <section aria-label="Model rates">
      <SectionHeader
        title={
          <>
            {PRICING_COPY.rates.titleBefore}
            {PRICING_COPY.rates.titleAccent}
          </>
        }
        description={PRICING_COPY.rates.description}
        action={
          <Button asChild variant="quiet" className="hidden sm:flex">
            <Link href={`/create/${filter}`}>
              {PRICING_COPY.rates.action[filter]}
              <ArrowUpRight weight="bold" className="size-3.5" />
            </Link>
          </Button>
        }
      />

      <div className="mt-3 flex flex-col gap-2 sm:mt-5 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedTabs
          value={filter}
          onValueChange={handleFilterChange}
          options={MODEL_FILTERS}
          ariaLabel={PRICING_COPY.rates.filterLabel}
          listClassName="max-sm:w-full max-sm:[&_[role=tab]]:flex-auto max-sm:[&_[role=tab]]:px-1 max-sm:[&_[role=tab]]:text-label"
          className="w-full sm:w-auto"
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              aria-label={`${PRICING_COPY.rates.sortLabel}: ${activeSort.label}`}
              className="w-full justify-between gap-2 sm:w-auto lg:h-8"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <ArrowsDownUp weight="bold" className="size-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">{PRICING_COPY.rates.sort}:</span>
                <span className="truncate">{activeSort.label}</span>
              </span>
              <CaretDown weight="bold" className="size-3 text-muted-foreground/80" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48 p-1">
            <DropdownMenuRadioGroup value={sort} onValueChange={handleSortChange}>
              {RATE_SORTS.map((option) => (
                <DropdownMenuRadioItem
                  key={option.value}
                  value={option.value}
                  className="group/sort gap-2 rounded-lg px-2.5 py-2"
                >
                  <span className="flex-1 font-medium text-foreground">{option.label}</span>
                  <Check
                    weight="bold"
                    className="size-4 shrink-0 text-brand opacity-0 transition-opacity group-data-[state=checked]/sort:opacity-100"
                  />
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-2 overflow-hidden rounded-2xl border border-border bg-surface sm:mt-4">
        <div className="grid grid-cols-[minmax(0,1fr)_12rem] sm:grid-cols-[minmax(0,1fr)_20rem]">
          <span className="px-3 py-2.5 text-xs text-muted-foreground sm:px-4">Model</span>
          <span className="rounded-t-2xl border-x border-border bg-surface-inset/70 px-3 py-2.5 text-right text-xs font-medium text-foreground sm:px-4">
            Price
          </span>
        </div>

        {visible.length === 0 ? (
          <p role="status" className="bg-surface px-4 py-6 text-center text-xs text-muted-foreground">
            {PRICING_COPY.rates.unavailable}
          </p>
        ) : null}

        {visible.map((row, index) => (
          <PricingModelRow
            key={`${row.kind}-${row.model.slug}-${row.resolution ?? "base"}`}
            row={row}
            isLast={index === visible.length - 1}
          />
        ))}
      </div>

      {remaining > 0 ? (
        <div className="mt-3 flex justify-center">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="w-full sm:w-auto"
            onClick={() => setVisibleCount((count) => count + RATE_PAGE_SIZE)}
          >
            {PRICING_COPY.rates.loadMore}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
