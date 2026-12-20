import { Suspense } from "react";
import { Pricing } from "@/components/pricing";
import { SITE_ENTRIES } from "@aquile/site-content";
import type { PaddleEnvironment } from "@/components/pricing/types";
import { getCatalog } from "@/lib/catalog/query";

export const instant = true;

export const metadata = {
  title: "Pricing",
};

function paddleEnvironment(): PaddleEnvironment | undefined {
  const value = process.env.NEXT_PUBLIC_PADDLE_ENV ?? process.env.PADDLE_ENVIRONMENT;

  return value === "sandbox" || value === "production" ? value : undefined;
}

async function PricingContent() {
  const catalog = await getCatalog();

  return (
    <Pricing
      topUpPacks={SITE_ENTRIES.pricing?.topUpPacks}
      models={catalog.models}
      paddleClientToken={process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ?? process.env.PADDLE_CLIENT_TOKEN ?? ""}
      paddleEnvironment={paddleEnvironment()}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Pricing topUpPacks={SITE_ENTRIES.pricing?.topUpPacks} />}>
      <PricingContent />
    </Suspense>
  );
}
