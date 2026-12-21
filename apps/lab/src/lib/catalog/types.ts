import type { MediaItem } from "@/lib/media/types";
import type { ModelCapabilities, ModelVendor } from "@aquile/contracts/catalog";
import type { PriceUnit, PricingRules, RateExample } from "@aquile/contracts/pricing";
export type { PriceUnit } from "@aquile/contracts/pricing";
export type {
  GenerationMode,
  GenerationTask,
  ModelInputKind,
  ModelCapabilities,
  ModelVendor,
  InputRole,
  InputSlot,
} from "@aquile/contracts/catalog";

export type AudioTake = {
  id: string;
  title: string;
  kind: "audio";
  poster: string;
  duration: string;
  createdAt: string;
};

export type StudioTake = MediaItem | AudioTake;

/** One entry of the engine's offerings: a model a customer can use now, with its selling price. */
export type Offering = {
  model: {
    id: string;
    slug: string;
    name: string;
    summary: string;
    vendor: ModelVendor | null;
    capabilities: ModelCapabilities;
  };
  price: {
    unit: PriceUnit;
    unitPriceMicros: number;
    rules: PricingRules;
    example: RateExample;
    currency: string;
  };
};

/** From `minQuantity` outputs upward, each output costs `unitPrice` dollars. */
export type VolumeTier = {
  minQuantity: number;
  unitPrice: number;
};

export type OfferingsResponse = {
  offerings: Offering[];
};

export type QuoteResponse = {
  quote: {
    totalMicros: number;
  };
};

export type ModelOption = {
  id: string;
  slug: string;
  displayName: string;
  summary: string;
  vendor: ModelVendor | null;
  capabilities: ModelCapabilities;
  /** Promotional label shown in the model picker ("New", "Top", "Hot"). */
  badge?: string;
  unit: PriceUnit;
  unitPrice: number;
  /** True when resolution or audio raise the price above `unitPrice`. */
  priceVaries: boolean;
  tiers: VolumeTier[];
  resolutionMultipliers: Record<string, number>;
  audioMultiplier: number;
  discountPercent: number;
  example: { units: number; total: number };
};

/** The last quoted total in dollars; `pending` while a newer quote is on its way. */
export type Quote = {
  total: number | null;
  pending: boolean;
};
