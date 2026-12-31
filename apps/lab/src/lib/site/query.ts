import "server-only";
import { publicAssets, SITE_ENTRIES } from "@aquile/site-content";
import type { SiteEntries, SitePayload } from "./types";

// Public editorial media uses permanent URLs, including in local development.
const assets = publicAssets(process.env.STATIC_ASSETS_HOST || "pub-917af540fbdf414eab3de426ce99221e.r2.dev");

export async function getSite(...keys: (keyof SiteEntries)[]): Promise<SitePayload> {
  const entries = Object.fromEntries(keys.map((key) => [key, SITE_ENTRIES[key]]));
  return { entries, assets, urlsExpireAt: null };
}
