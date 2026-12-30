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
    [pick("storm-cavalry"), SHOWCASE_ITEMS.safariSelfie, pick("first-slide")],
    [pick("silk-and-wings"), pick("polar-ignition"), SHOWCASE_ITEMS.heliDrop],
    [pick("clockwork-carnival"), SHOWCASE_ITEMS.crosswalk, pick("brass-dragonfly")],
    [SHOWCASE_ITEMS.seaDog, pick("crystal-descent"), pick("canyon-house")],
    [pick("sky-platform"), SHOWCASE_ITEMS.coldCoke, pick("glacier-giant")],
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
