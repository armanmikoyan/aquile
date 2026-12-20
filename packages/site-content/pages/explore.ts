import type { SiteEntries } from "../types";
import { EXPLORE_ITEMS } from "../showcase";

export const explore = {
  items: EXPLORE_ITEMS,
} satisfies NonNullable<SiteEntries["explore"]>;
