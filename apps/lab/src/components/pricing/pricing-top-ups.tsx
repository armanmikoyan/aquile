"use client";

import { useState } from "react";
import { ShieldCheckIcon as ShieldCheck } from "@phosphor-icons/react/ssr";
import { SectionHeader } from "@/components/section-header";
import { DEFAULT_TOP_UP_PACKS, PRICING_COPY } from "./constants";
import { usePricingModels } from "./hooks";
import { PricingCustomTopUp } from "./pricing-custom-top-up";
import { PricingTopUpPacks } from "./pricing-top-up-packs";
import type { PricingModelsProps, TopUpPack } from "./types";

export function PricingTopUps({
  packs = DEFAULT_TOP_UP_PACKS,
  models = [],
  paddleClientToken,
  paddleEnvironment,
}: PricingModelsProps & { packs?: TopUpPack[] }) {
  const effectivePacks = packs.length > 0 ? packs : DEFAULT_TOP_UP_PACKS;
  const popular = effectivePacks.find((pack) => pack.popular) ?? effectivePacks[0];
  const [amount, setAmount] = useState(popular.price);
  const { videoModels, imageModels } = usePricingModels(models);

  return (
    <>
      <SectionHeader
        title={PRICING_COPY.topUps.title}
        description={PRICING_COPY.topUps.description}
        action={
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck weight="bold" className="size-3.5" />
            {PRICING_COPY.topUps.secure}
          </span>
        }
      />

      <PricingTopUpPacks packs={effectivePacks} amount={amount} onSelect={setAmount} />

      <p className="mt-2.5 text-xs text-muted-foreground">
        {PRICING_COPY.topUps.balance} · {PRICING_COPY.topUps.neverExpires}
      </p>

      <PricingCustomTopUp
        videoModels={videoModels}
        imageModels={imageModels}
        amount={amount}
        onAmountChange={setAmount}
        paddleClientToken={paddleClientToken}
        paddleEnvironment={paddleEnvironment}
      />

      <p className="mt-3 text-xs text-muted-foreground">{PRICING_COPY.topUps.capacityNote}</p>
    </>
  );
}
