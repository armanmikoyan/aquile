import "server-only";
import { cache } from "react";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineCached } from "@/lib/engine/data";
import type { OfferingsResponse } from "@/lib/catalog/types";
import { toModelOption } from "@/lib/catalog/utils";

export const getCatalog = cache(async () => {
  const data = await engineCached<OfferingsResponse>(ENGINE_PATHS.offerings);
  const offerings = data?.offerings ?? [];

  return { offerings, models: offerings.map(toModelOption) };
});
