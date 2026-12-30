import { PRICING_COPY } from "./constants";

export function PricingTopUpSummary() {
  return (
    <div>
      <p className="card-title">{PRICING_COPY.topUps.custom.name}</p>
      <p className="mt-1.5 detail-text">{PRICING_COPY.topUps.custom.minMax}</p>
    </div>
  );
}
