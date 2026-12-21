import { HomeHero } from "./home-hero";
import { HomeImages } from "./home-images";
import { HomePricing } from "./home-pricing";
import { HomeVideos } from "./home-videos";
import type { HomeProps } from "./types";
import { itemsOfKind } from "./utils";

export function Home({
  loading,
  wallColumns,
  imageItems = [],
  videoItems = [],
  pricingItems = [],
  pricingPoints,
}: HomeProps) {
  return (
    <>
      <HomeHero loading={loading} wallColumns={wallColumns} />
      <HomeVideos loading={loading} items={itemsOfKind(videoItems, "video")} />
      <HomeImages loading={loading} items={itemsOfKind(imageItems, "image")} />
      <HomePricing loading={loading} items={pricingItems} pricingPoints={pricingPoints} />
    </>
  );
}
