import { featuredImages } from "../collection";
import { communityVideos } from "../community-videos";
import type { SiteEntries } from "../types";
import { SHOWCASE_ITEMS } from "../showcase";
import { videoDrops } from "../video-drops";

const videos = [...videoDrops, ...communityVideos];
function pick(id: string) {
  const item = videos.find((video) => video.id === id);
  if (!item) throw new Error(`Missing home video: ${id}`);
  return item;
}

export const home = {
  wallColumns: [
    [SHOWCASE_ITEMS.safariSelfie, SHOWCASE_ITEMS.nightDrive, SHOWCASE_ITEMS.extraTime],
    [SHOWCASE_ITEMS.orangeRoom, SHOWCASE_ITEMS.heliDrop, SHOWCASE_ITEMS.coldCoke],
    [SHOWCASE_ITEMS.sandDrift, SHOWCASE_ITEMS.cashOut, SHOWCASE_ITEMS.sunsetRider],
    [SHOWCASE_ITEMS.seaDog, SHOWCASE_ITEMS.castleDuel, SHOWCASE_ITEMS.crosswalk],
    [SHOWCASE_ITEMS.jetSet, SHOWCASE_ITEMS.coldDrop, SHOWCASE_ITEMS.nightCap],
  ],
  imageItems: featuredImages,
  videoItems: [
    "storm-cavalry",
    "silk-and-wings",
    "canyon-house",
    "brass-dragonfly",
    "first-slide",
    "glacier-giant",
    "copper-kettle",
    "arctic-simulation",
    "plasma-tide",
    "above-the-neon",
  ].map(pick),
} satisfies NonNullable<SiteEntries["home"]>;
