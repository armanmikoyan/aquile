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
    [SHOWCASE_ITEMS.bridgeClash, SHOWCASE_ITEMS.safariSelfie, SHOWCASE_ITEMS.extraTime],
    [SHOWCASE_ITEMS.heliDrop, SHOWCASE_ITEMS.ashfield, SHOWCASE_ITEMS.coldCoke],
    [SHOWCASE_ITEMS.sandDrift, SHOWCASE_ITEMS.cashOut, SHOWCASE_ITEMS.sunsetRider],
    [SHOWCASE_ITEMS.seaDog, SHOWCASE_ITEMS.castleDuel, SHOWCASE_ITEMS.crosswalk],
    [SHOWCASE_ITEMS.jetSet, SHOWCASE_ITEMS.coldDrop, SHOWCASE_ITEMS.orangeRoom],
  ],
  imageItems: featuredImages,
  videoItems: [
    "pyramids-awake",
    "night-express",
    "clockwork-carnival",
    "sky-platform",
    "cosmic-manta",
    "crystal-descent",
    "pink-pursuit",
    "plasma-tide",
    "brass-dragonfly",
    "studio-portrait",
  ].map(pick),
} satisfies NonNullable<SiteEntries["home"]>;
