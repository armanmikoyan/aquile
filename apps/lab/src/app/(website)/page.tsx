import { Home } from "@/components/home";
import { EMPTY_SITE } from "@/components/site/constants";
import type { SitePayload } from "@/components/site/types";
import { resolveMediaItems, sitePath } from "@/components/site/utils";
import type { OfferingsResponse } from "@/components/studio/types";
import { toModelOption } from "@/components/studio/utils";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineCached } from "@/lib/engine/data";

/**
 * The wall is the first thing a visitor sees, so the homepage renders its media
 * in the first paint instead of streaming an empty shell. Data is still
 * request-time and server-cached, so there is no build-time engine dependency
 * and no per-request refetch.
 */
export const instant = false;

export default async function Page() {
  const [cachedSite, offerings] = await Promise.all([
    engineCached<SitePayload>(sitePath(["home"])),
    engineCached<OfferingsResponse>(ENGINE_PATHS.offerings),
  ]);
  const site = cachedSite ?? EMPTY_SITE;
  const home = site.entries.home;

  return (
    <Home
      wallColumns={home?.wallColumns.map((column) => resolveMediaItems(column, site.assets)) ?? []}
      imageItems={resolveMediaItems(home?.imageItems, site.assets)}
      videoItems={resolveMediaItems(home?.videoItems, site.assets)}
      pricingItems={resolveMediaItems(home?.pricingItems, site.assets)}
      pricingPoints={home?.pricingPoints}
      models={offerings?.offerings.map(toModelOption) ?? []}
    />
  );
}
