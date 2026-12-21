import { getSite } from "@/lib/site/query";
import { Explore } from "@/components/explore";
import { resolveMediaItems } from "@/lib/site/utils";
import { getFavoriteIds } from "@/lib/favorites/query";

export const metadata = {
  title: "Explore",
};

export default async function Page() {
  const site = await getSite("explore");
  const items = resolveMediaItems(site.entries.explore?.items, site.assets);

  const favoriteIds = getFavoriteIds(items.flatMap((item) => (item.assetId ? [item.assetId] : [])));
  return <Explore items={items} favoriteIds={favoriteIds} />;
}
