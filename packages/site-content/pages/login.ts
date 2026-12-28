import type { SiteEntries } from "../types";
import { SHOWCASE_ITEMS } from "../showcase";

export const login = {
  hero: SHOWCASE_ITEMS.extraTime,
  thumbnails: [SHOWCASE_ITEMS.orangeRoom, SHOWCASE_ITEMS.ashfield, SHOWCASE_ITEMS.tigerCityRun],
} satisfies NonNullable<SiteEntries["login"]>;
