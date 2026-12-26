"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CaretDownIcon as CaretDown, ShieldCheckIcon as ShieldCheck } from "@phosphor-icons/react/ssr";
import { RollingNumber } from "@/motion/rolling-number";
import { Button } from "@/ui/button";
import { createTopUpCheckout } from "./actions";
import { PRICING_COPY } from "./constants";
import { useTopUpEstimate } from "./hooks";
import { PaddleTopUpDialog } from "./paddle-top-up-dialog";
import type { PricingTopUpEstimateProps } from "./types";
import { ModelLogo } from "@/components/model/model-logo";
import { ModelPicker } from "@/components/model/model-picker";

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
  const { models, selectedModel, capacity, unit, setSelectedSlug } = useTopUpEstimate({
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
    <div className="flex flex-col gap-3 border-t border-border pt-4 xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0">
      <p className="text-xs font-medium">{PRICING_COPY.topUps.custom.calculatorTitle}</p>

      <div className="flex flex-wrap items-center gap-2">
        <p className="flex shrink-0 items-baseline gap-1 whitespace-nowrap text-xs text-muted-foreground">
          {PRICING_COPY.topUps.custom.estimateLabel}
          <span className="text-sm font-medium leading-none tracking-[-0.02em] tabular-nums text-foreground">
            <RollingNumber value={capacity} />
          </span>
          <span className="text-xs font-normal text-muted-foreground">{unit}</span>
        </p>
        <label htmlFor="custom-top-up-model" className="sr-only">
          {PRICING_COPY.topUps.custom.modelLabel}
        </label>
        <ModelPicker
          models={models}
          value={selectedModel?.id ?? ""}
          onChange={(id) => {
            const next = models.find((model) => model.id === id);
            if (next) setSelectedSlug(next.slug);
          }}
          side="bottom"
          align="start"
          className="w-[26rem]"
        >
          <button
            type="button"
            id="custom-top-up-model"
            className="flex min-h-9 min-w-0 grow basis-48 items-center justify-between gap-1.5 rounded-lg bg-surface-inset py-1.5 pl-2.5 pr-2 text-xs text-foreground outline-none transition-colors hover:bg-surface-hover focus-visible:ring-3 focus-visible:ring-foreground/50 aria-expanded:bg-surface-hover"
          >
            <span className="flex min-w-0 items-center gap-2">
              <ModelLogo vendor={selectedModel?.vendor ?? null} />
              <span className="text-left wrap-anywhere whitespace-normal">{selectedModel?.displayName ?? ""}</span>
            </span>
            <CaretDown weight="bold" className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </ModelPicker>
      </div>

      <div className="flex flex-col gap-1.5 border-t border-border pt-3">
        <Button type="button" size="cta" onClick={topUp} disabled={pending} className="lg:h-11 w-full">
          {pending ? (
            PRICING_COPY.topUps.custom.opening
          ) : (
            <>
              {PRICING_COPY.topUps.custom.topUp}{" "}
              <RollingNumber value={amount} useGrouping prefix={PRICING_COPY.topUps.currency} />
            </>
          )}
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-2xs text-muted-foreground">
          <ShieldCheck weight="bold" className="size-3.5" />
          {PRICING_COPY.topUps.secure}
        </p>
      </div>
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
