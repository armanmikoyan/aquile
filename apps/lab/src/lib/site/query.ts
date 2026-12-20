import "server-only";
import { publicAssets, SITE_ENTRIES } from "@aquile/site-content";
import { engineCached } from "@/lib/engine/data";
import { EMPTY_SITE } from "./constants";
import type { SiteEntries, SitePayload } from "./types";
import { sitePath } from "./utils";

const assets = process.env.STATIC_ASSETS_HOST ? publicAssets(process.env.STATIC_ASSETS_HOST) : null;

export async function getSite(...keys: (keyof SiteEntries)[]): Promise<SitePayload> {
  // Without a CDN, only the engine can issue fresh, short-lived media URLs.
  if (!assets && keys.some((key) => key !== "footer" && key !== "pricing" && key !== "sidebar")) {
    return (await engineCached<SitePayload>(sitePath(keys))) ?? EMPTY_SITE;
  }

  const entries = Object.fromEntries(keys.map((key) => [key, SITE_ENTRIES[key]]));
  return { entries, assets: assets ?? {}, urlsExpireAt: null };
}
