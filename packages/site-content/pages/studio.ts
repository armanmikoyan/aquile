import type { SiteEntries } from "../types";
import { ASSET_IDS } from "../assets/ids";
import { SHOWCASE_ITEMS } from "../showcase";

export const studio = {
  videoTakes: [SHOWCASE_ITEMS.extraTime, SHOWCASE_ITEMS.orangeRoom, SHOWCASE_ITEMS.ashfield],
  imageTakes: [SHOWCASE_ITEMS.freediver, SHOWCASE_ITEMS.shibuya, SHOWCASE_ITEMS.marcoValdez],
  audioTakes: [
    {
      id: "audio-1",
      title: "Neon Alley VO",
      posterAssetId: ASSET_IDS.shibuya,
      duration: "0:12",
      createdAt: "4 min ago",
    },
    {
      id: "audio-2",
      title: "Orange Room Score",
      posterAssetId: ASSET_IDS.orangeRoomPoster,
      duration: "0:30",
      createdAt: "22 min ago",
    },
    {
      id: "audio-3",
      title: "Last Light Ambience",
      posterAssetId: ASSET_IDS.freediver,
      duration: "0:18",
      createdAt: "1 hr ago",
    },
    {
      id: "audio-4",
      title: "Marco Valdez Theme",
      posterAssetId: ASSET_IDS.marcoValdez,
      duration: "0:24",
      createdAt: "3 hr ago",
    },
  ],
  referenceSamples: {
    subject: ASSET_IDS.marcoValdez,
    scene: ASSET_IDS.shibuya,
    product: ASSET_IDS.freediver,
    motion: ASSET_IDS.extraTimePoster,
  },
} satisfies NonNullable<SiteEntries["studio"]>;
