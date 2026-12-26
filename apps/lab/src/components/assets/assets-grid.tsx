"use client";

import { Skeleton } from "@/ui/skeleton";
import { assetKey } from "@/lib/media/utils";
import { useSyncExternalStore } from "react";
import { PresenceList } from "@/motion/presence-list";
import { aspectRatioNumber, balanceColumns } from "@/lib/site/utils";
import { AssetsWallSkeleton } from "./assets-skeleton";
import { AssetTile } from "./asset-tile";
import type { AssetsGridProps } from "./types";

const COLUMN_QUERIES = [
  { query: "(min-width: 1280px)", count: 6 },
  { query: "(min-width: 1024px)", count: 4 },
  { query: "(min-width: 640px)", count: 3 },
] as const;

const NARROW_COLUMNS = 2;

function readColumnCount() {
  if (typeof window.matchMedia !== "function") return NARROW_COLUMNS;

  return COLUMN_QUERIES.find((entry) => window.matchMedia(entry.query).matches)?.count ?? NARROW_COLUMNS;
}

function subscribeToColumnCount(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};

  const queries = COLUMN_QUERIES.map((entry) => window.matchMedia(entry.query));

  for (const query of queries) query.addEventListener("change", onChange);

  return () => {
    for (const query of queries) query.removeEventListener("change", onChange);
  };
}

function useColumnCount() {
  return useSyncExternalStore(subscribeToColumnCount, readColumnCount, () => null);
}

export function AssetsGrid({ groups, loading, favoriteIds, onFavoriteChange, onSelect }: AssetsGridProps) {
  const columnCount = useColumnCount();
  // Keep the responsive placeholder until hydration knows the viewport.
  // Rendering two real columns on desktop would move every tile on mount.
  if (columnCount === null) return <AssetsWallSkeleton />;

  return (
    <div aria-busy={loading} className="mt-3 flex flex-col gap-7">
      {groups.map((group) => {
        /* Deterministic columns keep earlier tiles in place when an older page appends. */
        const columns = balanceColumns(group.items, columnCount, (asset) => aspectRatioNumber(asset.aspect));

        return (
          <section key={group.key} aria-label={group.label}>
            <h3 className="sticky top-12 z-20 -mx-1 flex items-baseline gap-2 bg-background px-1 py-2 text-xs text-muted-foreground backdrop-blur">
              {group.label}
              <span className="text-2xs tabular-nums text-muted-foreground/60">{group.items.length}</span>
            </h3>
            <div className="mt-2 flex items-start gap-2.5">
              {columns.map((items, index) => (
                <div key={index} className="flex min-w-0 flex-1 flex-col gap-2.5">
                  <PresenceList items={items}>
                    {(asset) => (
                      <AssetTile
                        asset={asset}
                        favorite={favoriteIds.has(assetKey(asset))}
                        onFavoriteChange={(favorite) => onFavoriteChange(assetKey(asset), favorite)}
                        onSelect={onSelect}
                      />
                    )}
                  </PresenceList>
                  {loading && group === groups.at(-1) && (
                    <Skeleton aria-hidden data-page-tile className="aspect-square rounded-lg" />
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
