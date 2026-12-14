import { Suspense } from "react";
import { Assets } from "@/components/assets";
import { AssetsSkeleton } from "@/components/assets/assets-skeleton";
import type { EngineAssetPage, MediaItem } from "@/components/media-card/types";
import { toMediaItem } from "@/components/media-card/utils";
import { EMPTY_SITE } from "@/components/site/constants";
import type { SitePayload } from "@/components/site/types";
import { resolveMediaItems, sitePath } from "@/components/site/utils";
import { getFavoriteIds } from "@/lib/favorites/query";
import { MEDIA_PAGE_SIZE, mediaPath } from "@/lib/media/query";
import { engineCached, engineUser } from "@/lib/engine/data";

export const metadata = {
  title: "Assets",
};

const TRENDING_VIDEOS = 3;

async function AssetsContent() {
  const [data, site, favoriteIds] = await Promise.all([
    engineUser<EngineAssetPage>(mediaPath({ limit: MEDIA_PAGE_SIZE })),
    engineCached<SitePayload>(sitePath(["explore"])),
    getFavoriteIds(),
  ]);

  const explore = site ?? EMPTY_SITE;
  const assets = (data?.assets ?? []).map(toMediaItem).filter((item): item is MediaItem => item !== null);
  const trending = resolveMediaItems(explore.entries.explore?.items, explore.assets)
    .filter((item) => item.kind === "video")
    .slice(0, TRENDING_VIDEOS);

  return (
    <Assets assets={assets} trending={trending} favoriteIds={favoriteIds} initialCursor={data?.nextCursor ?? null} />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<AssetsSkeleton />}>
      <AssetsContent />
    </Suspense>
  );
}
