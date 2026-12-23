"use client";

import { ExploreResults } from "./explore-results";
import { ExploreToolbar } from "./explore-toolbar";
import { useExploreGallery } from "./hooks";
import type { ExploreGalleryItemsProps } from "./types";

export function ExploreGallery({ items = [], favoriteIds = [] }: ExploreGalleryItemsProps) {
  const gallery = useExploreGallery(items);

  return (
    <div className="flex flex-1 flex-col">
      <ExploreToolbar
        kind={gallery.kind}
        onKindChange={gallery.setKind}
        counts={gallery.counts}
        query={gallery.query}
        onQueryChange={gallery.setQuery}
      />
      <ExploreResults gallery={gallery} favoriteIds={favoriteIds} />
    </div>
  );
}
