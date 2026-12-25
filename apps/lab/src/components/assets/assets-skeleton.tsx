"use client";

import { Skeleton } from "@/ui/skeleton";
import { PageShell } from "@/ui/page-shell";
import { AssetsDropZone } from "./assets-drop-zone";
import { AssetsHeader } from "./assets-header";
import { AssetsSourceFilter } from "./assets-source-filter";

/**
 * The header and drop zone are static, so they render live. The toolbar's
 * source labels are static too, only the counts wait. The wall uses neutral
 * square tiles because an account's real aspect ratios are unknown here.
 */
export function AssetsSkeleton() {
  return (
    <PageShell>
      <AssetsHeader />
      <AssetsDropZone />

      <div aria-hidden="true" data-assets-skeleton>
        <div className="flex flex-wrap items-center gap-2 py-2 sm:mt-4">
          <AssetsSourceFilter source="all" loading />
        </div>

        <AssetsWallSkeleton />
      </div>
    </PageShell>
  );
}

export function AssetsWallSkeleton() {
  return (
    <div className="mt-3 flex flex-col gap-7">
      <section>
        <div className="sticky top-12 z-20 -mx-1 flex h-8 items-center gap-2 bg-background px-1 backdrop-blur">
          <Skeleton className="h-3 w-12 rounded" />
          <Skeleton className="h-2.5 w-3 rounded" />
        </div>

        <div className="grid mt-2 grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {Array.from({ length: 12 }, (_value, index) => (
            <Skeleton key={index} className="aspect-square rounded-lg border border-transparent" />
          ))}
        </div>
      </section>
    </div>
  );
}
