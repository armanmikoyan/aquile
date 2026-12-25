"use client";

import { PricingTopUpAmount } from "./pricing-top-up-amount";
import { PricingTopUpEstimate } from "./pricing-top-up-estimate";
import { PricingTopUpSummary } from "./pricing-top-up-summary";
import type { PricingCustomTopUpProps } from "./types";

export function PricingCustomTopUp({
  videoModels,
  imageModels,
  amount,
  onAmountChange,
  paddleClientToken,
  paddleEnvironment,
}: PricingCustomTopUpProps) {
  return (
    <article className="mt-3 grid gap-4 rounded-xl border border-border bg-surface p-3 sm:p-4 xl:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_27rem] xl:items-center xl:gap-5">
      <PricingTopUpSummary />
      <PricingTopUpAmount amount={amount} onAmountChange={onAmountChange} />
      <PricingTopUpEstimate
        videoModels={videoModels}
        imageModels={imageModels}
        amount={amount}
        paddleClientToken={paddleClientToken}
        paddleEnvironment={paddleEnvironment}
      />
    </article>
  );
}
