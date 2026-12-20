import { HomeHero } from "./home-hero";
import { HomeImages } from "./home-images";
import { HomePricing } from "./home-pricing";
import { HomeVideos } from "./home-videos";
import type { HomeProps } from "./types";
import { itemsOfKind } from "./utils";

export function Home({ wallColumns, imageItems = [], videoItems = [], pricingItems = [], pricingPoints }: HomeProps) {
  return (
    <>
      <HomeHero wallColumns={wallColumns} />
      <HomeVideos items={itemsOfKind(videoItems, "video")} />
      <HomeImages items={itemsOfKind(imageItems, "image")} />
      <HomePricing items={pricingItems} pricingPoints={pricingPoints} />
    </>
  );
}
