export { collectionAssets, featuredAspects, featuredImages } from "./collection";
import { SEED_ASSETS } from "./assets";
import type { SiteEntries } from "./types";
import { validateContent } from "./validation";
import { nav } from "./navigation/menus";
import { sidebar } from "./navigation/sidebar";
import { footer } from "./navigation/footer";
import { home } from "./pages/home";
import { explore } from "./pages/explore";
import { pricing } from "./pages/pricing";
import { login } from "./pages/login";
import { studio } from "./pages/studio";

export { SEED_ASSETS, ASSET_IDS } from "./assets";
export { publicAssets } from "./assets/public-assets";
export { validateContent };

export const SITE_ENTRIES: Required<SiteEntries> = { nav, sidebar, footer, home, explore, pricing, login, studio };

validateContent(SITE_ENTRIES, SEED_ASSETS);
