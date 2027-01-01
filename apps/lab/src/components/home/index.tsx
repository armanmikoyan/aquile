import { VideoStudioPromo } from "./video-studio-promo";
import { Suspense, use } from "react";
import { resolveMediaItems } from "@/lib/site/utils";
import { HomeHero } from "./home-hero";
import { HomeImages } from "./home-images";
import { HomePromo } from "./home-promo";
import { HomeVideos } from "./home-videos";
import type { HomeProps } from "./types";
import { itemsOfKind } from "./utils";

function HomeGalleries({ site }: { site?: HomeProps["site"] }) {
  const data = site && use(site);
  const home = data?.entries.home;
  const assets = data?.assets ?? {};
  const videoItems = resolveMediaItems(home?.videoItems, assets);
  const imageItems = resolveMediaItems(home?.imageItems, assets);
  const clips = ["polar-ignition", "night-express", "cosmic-manta"].flatMap((id) => {
    const item = videoItems.find((video) => video.id === id && video.kind === "video");
    return item ? [{ src: item.src, poster: item.poster }] : [];
  });

  return (
    <>
      <HomeVideos loading={!data} items={itemsOfKind(videoItems, "video")} />
      <VideoStudioPromo clips={clips} />
      <HomeImages loading={!data} items={itemsOfKind(imageItems, "image")} />
    </>
  );
}

export function Home({ site, initialModels }: HomeProps) {
  return (
    <>
      <HomeHero site={site} initialModels={initialModels} />
      <HomePromo models={initialModels} />
      <Suspense fallback={<HomeGalleries />}>
        <HomeGalleries site={site} />
      </Suspense>
    </>
  );
}
