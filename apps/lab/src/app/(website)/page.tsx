import { Home } from "@/components/home";
import { getSite } from "@/lib/site/query";
import { resolveMediaItems } from "@/lib/site/utils";
import { Suspense } from "react";
import { HomeHero } from "@/components/home/home-hero";

export const instant = true;

export default function Page() {
  return (
    <Suspense fallback={<HomeHero loading />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const site = await getSite("home");
  const home = site.entries.home;

  return (
    <Home
      wallColumns={home?.wallColumns.map((column) => resolveMediaItems(column, site.assets)) ?? []}
      imageItems={resolveMediaItems(home?.imageItems, site.assets)}
      videoItems={resolveMediaItems(home?.videoItems, site.assets)}
      pricingItems={resolveMediaItems(home?.pricingItems, site.assets)}
      pricingPoints={home?.pricingPoints}
    />
  );
}
