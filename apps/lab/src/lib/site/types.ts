import type { SiteAsset, SiteEntries } from "@aquile/site-content/types";
export type * from "@aquile/site-content/types";

export type SiteStatus = "loading" | "ready" | "failed";

export interface SiteState {
  status: SiteStatus;
  entries: SiteEntries;
  assets: Record<string, SiteAsset>;
}
