import "server-only";
import { publicAssets, SITE_ENTRIES } from "@aquile/site-content";
import { engineRequest } from "@/lib/engine";
import { cacheLife, io } from "next/cache";
import { EMPTY_SITE } from "./constants";
import type { SiteEntries, SitePayload } from "./types";
import { sitePath } from "./utils";

const assets = process.env.STATIC_ASSETS_HOST ? publicAssets(process.env.STATIC_ASSETS_HOST) : null;

async function readSite(path: string): Promise<SitePayload> {
  "use cache";
  const result = await engineRequest<SitePayload>(path);
  if (!result.ok) {
    cacheLife("seconds");
    return EMPTY_SITE;
  }
  if (result.data.urlsExpireAt === null) cacheLife({ stale: 3600, revalidate: 86400, expire: 604800 });
  else cacheLife("hours");
  return result.data;
}

export async function getSite(...keys: (keyof SiteEntries)[]): Promise<SitePayload> {
  // Without a CDN, only the engine can issue fresh, short-lived media URLs.
  if (!assets && keys.some((key) => key !== "footer" && key !== "pricing" && key !== "sidebar")) {
    await io();
    return readSite(sitePath(keys));
  }

  const entries = Object.fromEntries(keys.map((key) => [key, SITE_ENTRIES[key]]));
  return { entries, assets: assets ?? {}, urlsExpireAt: null };
}
