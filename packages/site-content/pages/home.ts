import { withHomePreview } from "../home-previews";
import { withOpening } from "../video-openings";
import { featuredImages } from "../collection";
import { communityVideos } from "../community-videos";
import { frontierVideos } from "../frontier-videos";
import { horizonVideos } from "../horizon-videos";
import { motionVideos } from "../motion-videos";
import type { SiteEntries } from "../types";
import { SHOWCASE_ITEMS } from "../showcase";
import { videoDrops } from "../video-drops";

const bridge = SHOWCASE_ITEMS.bridgeClash;
// The wall rendition is cropped to portrait. Keep both sorcerers in the landscape tile.
const videos = [
  ...videoDrops,
  ...communityVideos,
  ...frontierVideos,
  ...motionVideos,
  ...horizonVideos,
  { ...bridge, wallAssetId: bridge.assetId },
];
function pick(id: string) {
  const item = videos.find((video) => video.id === id);
  if (!item) throw new Error(`Missing home video: ${id}`);
  return item;
}

export const home = {
  wallColumns: [
    [SHOWCASE_ITEMS.nightDrive, SHOWCASE_ITEMS.safariSelfie, SHOWCASE_ITEMS.extraTime],
    [SHOWCASE_ITEMS.heliDrop, SHOWCASE_ITEMS.ashfield, SHOWCASE_ITEMS.coldCoke],
    [SHOWCASE_ITEMS.sandDrift, SHOWCASE_ITEMS.cashOut, SHOWCASE_ITEMS.sunsetRider],
    [SHOWCASE_ITEMS.seaDog, SHOWCASE_ITEMS.castleDuel, SHOWCASE_ITEMS.crosswalk],
    [SHOWCASE_ITEMS.jetSet, SHOWCASE_ITEMS.coldDrop, SHOWCASE_ITEMS.orangeRoom],
  ].map((column) => column.map(withOpening)),
  imageItems: featuredImages,
  promoVideo: pick("fleet-collision"),
  videoItems: [
    "pyramids-awake",
    "night-express",
    "clockwork-carnival",
    "bridge-clash",
    "cosmic-manta",
    "crystal-descent",
    "pink-pursuit",
    "plasma-tide",
    "brass-dragonfly",
    "studio-portrait",
    "tower-clearance",
    "station-escape",
    "carrier-deep",
    "firefly-run",
    "tiny-kingdom",
    "sunlit-wings",
    "aurora-rider",
    "jade-flight",
    "nebula-rush",
    "frontier-motion-28",
  ]
    .map(pick)
    .map(withOpening)
    .map(withHomePreview),
} satisfies NonNullable<SiteEntries["home"]>;
