import { Suspense } from "react";
import { Pricing } from "@/components/pricing";
import { EMPTY_SITE } from "@/components/site/constants";
import type { SitePayload } from "@/components/site/types";
import { sitePath } from "@/components/site/utils";
import type { PaddleEnvironment } from "@/components/pricing/types";
import type { OfferingsResponse } from "@/components/studio/types";
import { toModelOption } from "@/components/studio/utils";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineCached } from "@/lib/engine/data";

export const metadata = {
  title: "Pricing",
};

function paddleEnvironment(): PaddleEnvironment | undefined {
  const value = process.env.NEXT_PUBLIC_PADDLE_ENV ?? process.env.PADDLE_ENVIRONMENT;

  return value === "sandbox" || value === "production" ? value : undefined;
}

async function PricingContent() {
  const [site, offerings] = await Promise.all([
    engineCached<SitePayload>(sitePath(["pricing"])),
    engineCached<OfferingsResponse>(ENGINE_PATHS.offerings),
  ]);

  return (
    <Pricing
      topUpPacks={(site ?? EMPTY_SITE).entries.pricing?.topUpPacks}
      models={offerings?.offerings.map(toModelOption) ?? []}
      paddleClientToken={process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ?? process.env.PADDLE_CLIENT_TOKEN ?? ""}
      paddleEnvironment={paddleEnvironment()}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Pricing />}>
      <PricingContent />
    </Suspense>
  );
}
