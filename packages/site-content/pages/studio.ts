import { withOpening } from "../video-openings";
import type { SiteEntries } from "../types";
import { ASSET_IDS } from "../assets/ids";
import { SHOWCASE_ITEMS } from "../showcase";

export const studio = {
  videoTakes: [
    withOpening(SHOWCASE_ITEMS.extraTime),
    withOpening(SHOWCASE_ITEMS.orangeRoom),
    withOpening(SHOWCASE_ITEMS.ashfield),
  ],
  imageTakes: [SHOWCASE_ITEMS.alpineSunrise, SHOWCASE_ITEMS.tigerCityRun, SHOWCASE_ITEMS.astronautOrbit],
  audioTakes: [
    {
      id: "audio-1",
      title: "Neon Alley VO",
      posterAssetId: ASSET_IDS.tigerCityRun,
      duration: "0:12",
      createdAt: "4 min ago",
    },
    {
      id: "audio-2",
      title: "Orange Room Score",
      posterAssetId: ASSET_IDS.neonBloom,
      duration: "0:30",
      createdAt: "22 min ago",
    },
    {
      id: "audio-3",
      title: "Last Light Ambience",
      posterAssetId: ASSET_IDS.alpineSunrise,
      duration: "0:18",
      createdAt: "1 hr ago",
    },
    {
      id: "audio-4",
      title: "Orbit Theme",
      posterAssetId: ASSET_IDS.astronautOrbit,
      duration: "0:24",
      createdAt: "3 hr ago",
    },
  ],
  referenceSamples: {
    subject: ASSET_IDS.astronautOrbit,
    scene: ASSET_IDS.tigerCityRun,
    product: ASSET_IDS.gourmetBurger,
    motion: ASSET_IDS.tigerCityRun,
  },
} satisfies NonNullable<SiteEntries["studio"]>;
