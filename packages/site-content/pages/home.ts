import { featuredImages } from "../collection";
import type { SiteEntries } from "../types";
import { SHOWCASE_ITEMS } from "../showcase";
import { videoDrops, type VideoDropId } from "../video-drops";

const drop = (id: VideoDropId) => videoDrops.find((item) => item.id === id)!;

export const home = {
  wallColumns: [
    [drop("studio-portrait"), SHOWCASE_ITEMS.bridgeClash, SHOWCASE_ITEMS.nightCap],
    [SHOWCASE_ITEMS.castleDuel, drop("lunar-landing"), SHOWCASE_ITEMS.coldCoke],
    [drop("neon-pursuit"), SHOWCASE_ITEMS.heliDrop, drop("kitchen-fire")],
    [SHOWCASE_ITEMS.nightDrive, drop("desert-light"), SHOWCASE_ITEMS.extraTime],
    [drop("copper-kettle"), SHOWCASE_ITEMS.orangeRoom, SHOWCASE_ITEMS.sunsetRider],
  ],
  imageItems: featuredImages,
  videoItems: videoDrops,
} satisfies NonNullable<SiteEntries["home"]>;
