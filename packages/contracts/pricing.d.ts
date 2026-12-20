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
