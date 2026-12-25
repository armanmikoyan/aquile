import type { PriceUnit, PricingRules, RateExample } from "@aquile/contracts/pricing";
export type { PriceUnit, PricingRules, RateExample, VolumeTier } from "@aquile/contracts/pricing";
import type { GenerationSettingsInput } from "@/modules/catalog";
import type { CURRENCY, QUOTE_KINDS } from "./constants";

export type QuoteKind = (typeof QUOTE_KINDS)[number];

export type Currency = typeof CURRENCY;

export interface ModelPrice {
  unit?: PriceUnit;
  id: string;
  modelId: string;
  unitPriceMicros: number;
  rules: PricingRules;
  active: boolean;
  updatedAt: string;
}

export interface ModelPriceRow {
  id: string;
  model_id: string;
  unit_price_micros: string | number;
  pricing_rules: unknown;
  active: boolean;
  updated_at: string;
}

export interface PriceTotals {
  subtotalMicros: number;
  discountMicros: number;
  totalMicros: number;
}

/** Public selling rate for one active model; model details stay with catalog. */
export interface PricingRate {
  modelId: string;
  unit: PriceUnit;
  unitPriceMicros: number;
  rules: PricingRules;
  example: RateExample;
  currency: Currency;
  updatedAt: string;
}

export interface QuoteRequest {
  textUnits?: number;
  prompt?: string | null;
  kind: QuoteKind;
  modelId: string;
  settings: GenerationSettingsInput;
  quantity: number;
}

/** Stateless quote; generation persists it as the accepted snapshot and never reprices. */
export interface Quote {
  kind: QuoteKind;
  modelId: string;
  modelSlug: string;
  settings: GenerationSettingsInput;
  unit: PriceUnit;
  units: number;
  quantity: number;
  unitPriceMicros: number;
  subtotalMicros: number;
  discountMicros: number;
  totalMicros: number;
  currency: Currency;
  priceUpdatedAt: string;
  modelUpdatedAt: string;
  quotedAt: string;
}
