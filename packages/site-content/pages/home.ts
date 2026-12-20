import type { SiteEntries } from "../types";
import { SHOWCASE_ITEMS } from "../showcase";

export const home = {
  wallColumns: [
    [SHOWCASE_ITEMS.jetSet, SHOWCASE_ITEMS.bridgeClash, SHOWCASE_ITEMS.nightCap],
    [SHOWCASE_ITEMS.castleDuel, SHOWCASE_ITEMS.crosswalk, SHOWCASE_ITEMS.coldCoke],
    [SHOWCASE_ITEMS.safariSelfie, SHOWCASE_ITEMS.heliDrop, SHOWCASE_ITEMS.sandDrift],
    [SHOWCASE_ITEMS.nightDrive, SHOWCASE_ITEMS.seaDog, SHOWCASE_ITEMS.extraTime],
    [SHOWCASE_ITEMS.cashOut, SHOWCASE_ITEMS.orangeRoom, SHOWCASE_ITEMS.sunsetRider],
  ],
  imageItems: [
    SHOWCASE_ITEMS.astronautOrbit,
    SHOWCASE_ITEMS.tigerCityRun,
    SHOWCASE_ITEMS.nuclearSelfie,
    SHOWCASE_ITEMS.shibuya,
    SHOWCASE_ITEMS.freediver,
    SHOWCASE_ITEMS.marcoValdez,
  ],
  videoItems: [
    SHOWCASE_ITEMS.extraTime,
    SHOWCASE_ITEMS.crosswalk,
    SHOWCASE_ITEMS.sunsetRider,
    SHOWCASE_ITEMS.nightDrive,
    SHOWCASE_ITEMS.safariSelfie,
    SHOWCASE_ITEMS.seaDog,
    SHOWCASE_ITEMS.orangeRoom,
    SHOWCASE_ITEMS.nightCap,
    SHOWCASE_ITEMS.jetSet,
  ],
  pricingItems: [
    SHOWCASE_ITEMS.freediver,
    SHOWCASE_ITEMS.extraTime,
    SHOWCASE_ITEMS.shibuya,
    SHOWCASE_ITEMS.orangeRoom,
    SHOWCASE_ITEMS.marcoValdez,
    SHOWCASE_ITEMS.ashfield,
    SHOWCASE_ITEMS.extraTimeStill,
    SHOWCASE_ITEMS.orangeRoom,
    SHOWCASE_ITEMS.ashfieldStill,
    SHOWCASE_ITEMS.extraTime,
    SHOWCASE_ITEMS.orangeRoomStill,
    SHOWCASE_ITEMS.marcoValdez,
  ],
  pricingPoints: ["No subscription", "Balance never expires", "Cost shown up front"],
} satisfies NonNullable<SiteEntries["home"]>;
