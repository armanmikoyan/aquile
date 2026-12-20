import { getSite } from "@/lib/site/query";
import { Explore } from "@/components/explore";
import { resolveMediaItems } from "@/lib/site/utils";
import { getFavoriteIds } from "@/lib/favorites/query";

export const metadata = {
  title: "Explore",
};

export default async function Page() {
  const favoriteIds = getFavoriteIds();
  const site = await getSite("explore");
  const items = resolveMediaItems(site.entries.explore?.items, site.assets);

  return <Explore items={items} favoriteIds={favoriteIds} />;
}
