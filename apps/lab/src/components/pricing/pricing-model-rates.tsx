"use client";

import { useState } from "react";
import { Link } from "@/components/link";
import { ArrowUpRightIcon as ArrowUpRight } from "@phosphor-icons/react/ssr";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SectionHeader } from "@/components/section-header";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { AnimatedHeight } from "@/motion/animated-height";
import { Button } from "@/ui/button";
import { INSTANT_TRANSITION, LAYOUT_SPRING } from "@/motion/constants";
import { MODEL_FILTERS, PRICING_COPY } from "./constants";
import { usePricingModels } from "./hooks";
import { PricingModelRow } from "./pricing-model-row";
import type { ModelFilter, PricingModelsProps } from "./types";

export function PricingModelRates({ models = [] }: PricingModelsProps) {
  const [filter, setFilter] = useState<ModelFilter>("video");
  const reduceMotion = useReducedMotion();
  const { videoModels, imageModels } = usePricingModels(models);
  const visible = (filter === "video" ? videoModels : imageModels).map((model) => ({ kind: filter, model }));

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

      <SegmentedTabs
        value={filter}
        onValueChange={setFilter}
        options={MODEL_FILTERS}
        ariaLabel={PRICING_COPY.rates.filterLabel}
        listClassName="max-sm:w-full max-sm:[&_[role=tab]]:flex-auto max-sm:[&_[role=tab]]:px-1 max-sm:[&_[role=tab]]:text-label"
        className="mt-3 w-full sm:mt-5"
      />

      <div className="mt-2 sm:mt-4 overflow-hidden rounded-2xl bg-surface">
        <div className="hidden grid-cols-[1fr_14rem] bg-surface px-5 py-3 tabular-nums text-xs uppercase tracking-[0.1em] text-muted-foreground md:grid">
          <span>Model</span>
          <span className="text-right">Rate</span>
        </div>

        {visible.length === 0 ? (
          <p role="status" className="bg-surface px-5 py-6 text-center text-xs text-muted-foreground">
            {PRICING_COPY.rates.unavailable}
          </p>
        ) : null}

        <AnimatedHeight>
          <div className="relative">
            <AnimatePresence initial={false} mode="popLayout">
              {visible.map((row) => (
                <motion.div
                  key={`${row.kind}-${row.model.slug}`}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{
                    opacity: 0,
                    transition: reduceMotion ? INSTANT_TRANSITION : { duration: 0.1 },
                  }}
                  transition={reduceMotion ? INSTANT_TRANSITION : LAYOUT_SPRING}
                  className="relative grid gap-3 bg-surface px-3 py-3 sm:px-5 sm:py-4 after:absolute after:inset-x-5 after:bottom-0 after:h-px after:bg-border after:content-[''] last:after:hidden md:grid-cols-[1fr_14rem] md:items-start md:gap-6"
                >
                  <PricingModelRow row={row} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </AnimatedHeight>
      </div>
    </section>
  );
}
