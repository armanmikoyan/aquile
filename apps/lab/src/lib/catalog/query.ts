import "server-only";
import { cache } from "react";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineRequest } from "@/lib/engine";
import { cacheLife, io } from "next/cache";
import { catalogSnapshot } from "@/lib/catalog/snapshot";
import type { OfferingsResponse } from "@/lib/catalog/types";
import { toModelOption } from "@/lib/catalog/utils";

async function readOfferings() {
  "use cache";
  const result = await engineRequest<OfferingsResponse>(ENGINE_PATHS.offerings);
  const offerings = result.ok ? (result.data?.offerings ?? []) : [];
  // The first catalog sync after a migration can still be pending.
  if (offerings.length) cacheLife("minutes");
  else if (result.ok) cacheLife({ stale: 30, revalidate: 30, expire: 60 });
  else cacheLife("seconds");
  return offerings;
}

export const getCatalog = cache(async () => {
  await io();
  const liveOfferings = await readOfferings();
  const offerings = liveOfferings.length > 0 ? liveOfferings : catalogSnapshot;

  return { offerings, models: offerings.map(toModelOption) };
});
