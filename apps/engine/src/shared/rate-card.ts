import config from "./pricing.json" with { type: "json" };
import type { PriceUnit, PricingRules } from "@aquile/contracts/pricing";

export interface RateCard {
  unit: string;
  providerRates: { amount: number; unit: string; label?: string }[];
  fixedPriceMicros?: number;
  baseRateIndex?: number;
  markup?: number;
  rules: PricingRules;
}
export const prices: Record<string, RateCard> = config.models;
export const priceVersion = config.updatedAt;
if (
  !Number.isFinite(Date.parse(priceVersion)) ||
  !Number.isFinite(config.defaultMarkup) ||
  config.defaultMarkup <= 0 ||
  Object.entries<number>(config.categories).some(
    ([mode, value]) => !["image", "video", "audio"].includes(mode) || !Number.isFinite(value) || value <= 0,
  )
)
  throw new Error("Invalid pricing policy");
const units: Record<PriceUnit, string> = {
  per_render: "output",
  per_character: "character",
  per_byte: "utf8Byte",
  per_image: "output",
  per_second: "durationSecond",
};

const valid = (n: number) => Number.isFinite(n) && n > 0;
const money = (n: number) => Number.isSafeInteger(n) && n > 0;

export function sellingPrice(
  card: RateCard,
  mode: string,
  unit: PriceUnit,
  policy: { defaultMarkup: number; categories: Record<string, number> } = config,
) {
  const { fixedPriceMicros, baseRateIndex, providerRates, rules } = card;
  if (
    card.unit !== unit ||
    !providerRates.every((r) => valid(r.amount) && r.unit) ||
    !valid(rules.audioMultiplier) ||
    !Object.values(rules.resolutionMultipliers).every(valid) ||
    !rules.tiers.every(
      (t, i) =>
        money(t.minQuantity) && money(t.unitPriceMicros) && (!i || rules.tiers[i - 1].minQuantity < t.minQuantity),
    ) ||
    !(rules.discountPercent >= 0 && rules.discountPercent <= 100)
  )
    throw new Error("Invalid rate card");
  if (fixedPriceMicros !== undefined) {
    if (!money(fixedPriceMicros) || baseRateIndex !== undefined || card.markup !== undefined)
      throw new Error("Invalid fixed price");
    return fixedPriceMicros;
  }
  const base = baseRateIndex === undefined ? undefined : providerRates[baseRateIndex];
  const markup = card.markup ?? policy.categories[mode] ?? policy.defaultMarkup;
  if (!base || base.unit !== units[unit] || !valid(markup))
    throw new Error("Invalid markup or incompatible provider unit");
  const result = Math.round(base.amount * 1_000_000 * markup);
  if (!money(result)) throw new Error("Invalid selling price");
  return result;
}
