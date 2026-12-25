import { describe, it, expect } from "vitest";
import { sellingPrice, type RateCard } from "./rate-card";
const card: RateCard = {
  unit: "per_image",
  providerRates: [{ amount: 0.012345, unit: "output" }],
  baseRateIndex: 0,
  rules: { tiers: [], resolutionMultipliers: {}, audioMultiplier: 1, discountPercent: 0 },
};
const policy = { defaultMarkup: 2, categories: { image: 1.5 } };
describe("versioned rate card", () => {
  it("uses model, category and fallback policies, rounding once to a micro", () => {
    expect(sellingPrice({ ...card, markup: 1 }, "image", "per_image", policy)).toBe(12345);
    expect(sellingPrice(card, "image", "per_image", policy)).toBe(18518);
    expect(sellingPrice(card, "image", "per_image", { ...policy, categories: {} })).toBe(24690);
  });
  it("rejects incompatible or ambiguous rates", () => {
    expect(() => sellingPrice({ ...card, fixedPriceMicros: 5 }, "image", "per_image")).toThrow();
    expect(() => sellingPrice({ ...card, markup: -1 }, "image", "per_image")).toThrow();
    const speech = { ...card, unit: "per_render", providerRates: [{ amount: 0.0001, unit: "character" }] };
    expect(() => sellingPrice(speech, "audio", "per_render")).toThrow();
    expect(sellingPrice({ ...speech, baseRateIndex: undefined, fixedPriceMicros: 1500 }, "audio", "per_render")).toBe(
      1500,
    );
  });
});
