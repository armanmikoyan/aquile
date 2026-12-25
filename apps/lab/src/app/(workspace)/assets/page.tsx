import { Assets } from "@/components/assets";
import { firstMediaPage } from "@/lib/media/actions";
import { getSite } from "@/lib/site/query";
import { resolveMediaItems } from "@/lib/site/utils";

export const metadata = {
  title: "Assets",
};

const TRENDING_VIDEOS = 3;

export default async function Page() {
  const { items: assets, nextCursor } = await firstMediaPage("assets");

  if (assets.length) {
    return <Assets assets={assets} initialCursor={nextCursor} />;
  }

  const explore = await getSite("explore");
  const trending = resolveMediaItems(explore.entries.explore?.items, explore.assets)
    .filter((item) => item.kind === "video" && item.prompt.trim())
    .slice(0, TRENDING_VIDEOS);

  return <Assets assets={assets} trending={trending} initialCursor={nextCursor} />;
}
