import { Suspense, use } from "react";
import { resolveMediaItems } from "@/lib/site/utils";
import { HomeHero } from "./home-hero";
import { HomeImages } from "./home-images";
import { HomePricing } from "./home-pricing";
import { HomeVideos } from "./home-videos";
import type { HomeProps } from "./types";
import { itemsOfKind } from "./utils";

function HomeGalleries({ site }: { site?: HomeProps["site"] }) {
  const data = site && use(site);
  const home = data?.entries.home;
  const assets = data?.assets ?? {};
  const videoItems = resolveMediaItems(home?.videoItems, assets);
  const imageItems = resolveMediaItems(home?.imageItems, assets);
  const pricingItems = resolveMediaItems(home?.pricingItems, assets);

  return (
    <>
      <HomeVideos loading={!data} items={itemsOfKind(videoItems, "video")} />
      <HomeImages loading={!data} items={itemsOfKind(imageItems, "image")} />
      <HomePricing loading={!data} items={pricingItems} pricingPoints={home?.pricingPoints} />
    </>
  );
}

export function Home({ site, initialModels }: HomeProps) {
  return (
    <>
      <HomeHero site={site} initialModels={initialModels} />
      <Suspense fallback={<HomeGalleries />}>
        <HomeGalleries site={site} />
      </Suspense>
    </>
  );
}
