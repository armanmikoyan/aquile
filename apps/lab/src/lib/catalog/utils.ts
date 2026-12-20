import { microsToUSD } from "@/lib/billing/money";
import { MODEL_BADGES } from "./constants";
import type { Offering, ModelOption } from "./types";
export function toModelOption({ model, price }: Offering): ModelOption {
  const { tiers, resolutionMultipliers, audioMultiplier } = price.rules;

  return {
    id: model.id,
    slug: model.slug,
    displayName: model.name,
    summary: model.summary,
    vendor: model.vendor,
    capabilities: model.capabilities,
    badge: MODEL_BADGES[model.slug],
    unit: price.unit,
    unitPrice: microsToUSD(price.unitPriceMicros),
    priceVaries: Object.values(resolutionMultipliers).some((multiplier) => multiplier > 1) || audioMultiplier > 1,
    tiers: tiers.map((tier) => ({ minQuantity: tier.minQuantity, unitPrice: microsToUSD(tier.unitPriceMicros) })),
    resolutionMultipliers,
    audioMultiplier,
    discountPercent: price.rules.discountPercent,
    example: { units: price.example.units, total: microsToUSD(price.example.totalMicros) },
  };
}
