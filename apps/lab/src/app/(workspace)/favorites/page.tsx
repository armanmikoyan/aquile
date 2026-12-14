import { Suspense } from "react";
import { Favorites } from "@/components/favorites";
import { FavoritesSkeleton } from "@/components/favorites/favorites-skeleton";
import type { MediaItem } from "@/components/media-card/types";
import { toMediaItem } from "@/components/media-card/utils";
import { getFavorites } from "@/lib/favorites/query";

export const metadata = {
  title: "Favorites",
};

async function FavoritesContent() {
  const favorites = await getFavorites();
  const items = (favorites?.assets ?? []).map(toMediaItem).filter((item): item is MediaItem => item !== null);

  return <Favorites items={items} initialCursor={favorites?.nextCursor ?? null} />;
}

export default function Page() {
  return (
    <Suspense fallback={<FavoritesSkeleton />}>
      <FavoritesContent />
    </Suspense>
  );
}
