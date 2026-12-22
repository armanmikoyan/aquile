import type { MediaItem } from "@/lib/media/types";
import { PageShell } from "@/ui/page-shell";
import { ExploreGallery } from "./explore-gallery";
import { ExploreHeader } from "./explore-header";

export function Explore({
  items = [],
  favoriteIds = [],
}: {
  items?: MediaItem[];
  favoriteIds?: string[] | Promise<string[]>;
}) {
  return (
    <PageShell className="px-4">
      <ExploreHeader />
      <ExploreGallery items={items} favoriteIds={favoriteIds} />
    </PageShell>
  );
}
