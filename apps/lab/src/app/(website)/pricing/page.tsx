import { Suspense } from "react";
import { Pricing } from "@/components/pricing";
import { SITE_ENTRIES } from "@aquile/site-content";
import { getPaddleConfig } from "@/lib/billing/paddle";
import { getCatalog } from "@/lib/catalog/query";
import { studioModels } from "@/lib/catalog/snapshot";

export const instant = true;

export const metadata = {
  title: "Pricing",
};

async function PricingContent() {
  const catalog = await getCatalog();

  return <Pricing topUpPacks={SITE_ENTRIES.pricing?.topUpPacks} models={catalog.models} {...getPaddleConfig()} />;
}

export default function Page() {
  return (
    <Suspense fallback={<Pricing topUpPacks={SITE_ENTRIES.pricing?.topUpPacks} models={studioModels} />}>
      <PricingContent />
    </Suspense>
  );
}
