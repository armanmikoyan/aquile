export const QUOTE_KINDS = ["create", "edit"] as const;

export const CURRENCY = "USD";

/** Default selling units. Audio models without a duration use a per-render rate. */
export const PRICE_UNITS = {
  video: "per_second",
  image: "per_image",
  audio: "per_second",
} as const;

export const MAX_QUOTE_QUANTITY = 500;

/** Length of the example clip each video rate is priced at. */
export const EXAMPLE_VIDEO_SECONDS = 6;
