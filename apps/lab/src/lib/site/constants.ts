import type { SitePayload } from "./types";

export const EMPTY_SITE: SitePayload = { entries: {}, assets: {}, urlsExpireAt: null };

/**
 * Bump when the seeded site entries change shape. The lab caches the public
 * payload for hours, so the version keeps a stale copy from outliving a deploy
 * that removed or renamed a section.
 */
export const SITE_CACHE_VERSION = 23;
