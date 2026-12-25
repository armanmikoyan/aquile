/** Durationless audio is priced once per accepted output, not per second. */
export type PriceUnit = "per_second" | "per_image" | "per_render" | "per_character" | "per_byte";

/** From `minQuantity` outputs upward, each output is sold at `unitPriceMicros`. */
export interface VolumeTier {
  minQuantity: number;
  unitPriceMicros: number;
}

export interface PricingRules {
  tiers: VolumeTier[];
  resolutionMultipliers: Record<string, number>;
  audioMultiplier: number;
  discountPercent: number;
}

/** The price of one example output at base settings: a short clip for video, one image for stills. */
export interface RateExample {
  units: number;
  totalMicros: number;
}
