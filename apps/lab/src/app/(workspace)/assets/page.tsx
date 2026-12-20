import { Assets } from "@/components/assets";
import { firstMediaPage } from "@/lib/media/actions";
import { getSite } from "@/lib/site/query";
import { resolveMediaItems } from "@/lib/site/utils";
import { getFavoriteIds } from "@/lib/favorites/query";

export const metadata = {
  title: "Assets",
};

const TRENDING_VIDEOS = 3;

export default async function Page() {
  const [{ items: assets, nextCursor }, favoriteIds] = await Promise.all([firstMediaPage("assets"), getFavoriteIds()]);

  if (assets.length) {
    return <Assets assets={assets} favoriteIds={favoriteIds} initialCursor={nextCursor} />;
  }

  const explore = await getSite("explore");
  const trending = resolveMediaItems(explore.entries.explore?.items, explore.assets)
    .filter((item) => item.kind === "video")
    .slice(0, TRENDING_VIDEOS);

  return <Assets assets={assets} trending={trending} initialCursor={nextCursor} />;
}
