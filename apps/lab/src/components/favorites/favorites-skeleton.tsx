import { MediaGridSkeleton } from "@/components/media-grid-skeleton";
import { PageShell } from "@/ui/page-shell";
import { FavoritesHeader } from "./favorites-header";

/** The header is static, so only the saved frames wait behind placeholders. */
export function FavoritesSkeleton() {
  return (
    <PageShell className="px-4">
      <FavoritesHeader />
      <MediaGridSkeleton className="mt-3 sm:mt-5" />
    </PageShell>
  );
}
