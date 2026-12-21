"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon as ArrowRight, CaretDownIcon as CaretDown } from "@phosphor-icons/react/ssr";
import { RollingNumber } from "@/motion/rolling-number";
import { Button } from "@/ui/button";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { createTopUpCheckout } from "./actions";
import { PRICING_COPY, TOP_UP_MODES } from "./constants";
import { useTopUpEstimate } from "./hooks";
import { PaddleTopUpDialog } from "./paddle-top-up-dialog";
import type { PricingTopUpEstimateProps } from "./types";
import { formatUSDRate } from "@/lib/billing/money";
import { ModelLogo } from "@/components/model/model-logo";
import { ModelPicker } from "@/components/model/model-picker";
import { formatDuration } from "@/components/studio/utils";

export function PricingTopUpEstimate({
  videoModels,
  imageModels,
  amount,
  paddleClientToken = "",
  paddleEnvironment,
}: PricingTopUpEstimateProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<{ transactionId: string; amount: number; feeCents: number } | null>(null);
  const { mode, setMode, models, selectedModel, rate, capacity, unit, setSelectedSlug } = useTopUpEstimate({
    videoModels,
    imageModels,
    amount,
  });

  const topUp = () => {
    setCheckout(null);
    if (!paddleClientToken) {
      setError(PRICING_COPY.topUps.custom.unavailable);
      return;
    }

    setError(null);
    startTransition(async () => {
      let result;
      try {
        result = await createTopUpCheckout(amount);
      } catch {
        setError(PRICING_COPY.topUps.custom.checkoutError);
        return;
      }

      if (!result.ok) {
        if (result.status === 401) {
          router.push(`/login?next=${encodeURIComponent("/pricing")}`);
          return;
        }

        setError(result.message);
        return;
      }

      setCheckout({ transactionId: result.transactionId, amount, feeCents: result.feeCents });
    });
  };

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
      <div>
        <p className="text-sm font-medium">{PRICING_COPY.topUps.custom.calculatorTitle}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {PRICING_COPY.topUps.custom.calculatorDescription}
        </p>
      </div>

      <div className="rounded-lg bg-surface p-3">
        <SegmentedTabs
          value={mode}
          onValueChange={setMode}
          options={TOP_UP_MODES}
          ariaLabel={PRICING_COPY.topUps.custom.modeLabel}
          fullWidth
          className="w-full gap-0"
        />

        <label htmlFor="custom-top-up-model" className="mt-3 block text-xs text-muted-foreground">
          {PRICING_COPY.topUps.custom.modelLabel}
        </label>
        <ModelPicker
          models={models}
          value={selectedModel?.id ?? ""}
          onChange={(id) => {
            const next = models.find((model) => model.id === id);
            if (next) setSelectedSlug(next.slug);
          }}
          side="left"
          align="center"
        >
          <button
            type="button"
            id="custom-top-up-model"
            className="mt-1.5 flex h-9 w-full items-center justify-between gap-1.5 rounded-lg bg-surface-inset py-2 pl-2.5 pr-2 text-xs text-foreground outline-none transition-colors hover:bg-surface-hover focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-surface-hover"
          >
            <span className="flex min-w-0 items-center gap-2">
              <ModelLogo vendor={selectedModel?.vendor ?? null} />
              <span className="truncate">{selectedModel?.displayName ?? ""}</span>
            </span>
            <CaretDown weight="bold" className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </ModelPicker>

        <div className="mt-3 border-t border-border pt-3">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-xs text-muted-foreground">{PRICING_COPY.topUps.custom.estimateLabel}</p>
            <p className="text-[0.9375rem] font-medium leading-none tracking-[-0.02em] tabular-nums">
              <RollingNumber value={capacity} />
              <span className="ml-1 text-xs font-normal tracking-normal text-muted-foreground">{unit}</span>
            </p>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            <span className="tabular-nums">{formatUSDRate(rate)}</span>{" "}
            {mode === "video"
              ? `${PRICING_COPY.rates.perSecond}, ${formatDuration(selectedModel?.example.units ?? 0)} ${PRICING_COPY.rates.each}`
              : PRICING_COPY.rates.perImage}
          </p>
        </div>
      </div>

      <Button type="button" size="cta" onClick={topUp} disabled={pending} className="w-full">
        {pending ? (
          PRICING_COPY.topUps.custom.opening
        ) : (
          <>
            {PRICING_COPY.topUps.custom.topUp}{" "}
            <RollingNumber value={amount} useGrouping prefix={PRICING_COPY.topUps.currency} />
            <ArrowRight weight="bold" className="size-3.5" />
          </>
        )}
      </Button>
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
      {checkout ? (
        <PaddleTopUpDialog
          key={checkout.transactionId}
          transactionId={checkout.transactionId}
          summary={checkout}
          token={paddleClientToken}
          environment={paddleEnvironment}
        />
      ) : null}
    </div>
  );
}
