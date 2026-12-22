"use client";

import { Skeleton } from "@/ui/skeleton";
import { PageShell } from "@/ui/page-shell";
import { AssetsDropZone } from "./assets-drop-zone";
import { AssetsHeader } from "./assets-header";
import { AssetsSourceFilter } from "./assets-source-filter";

const SKELETON_GROUPS = 1;

/**
 * The header and drop zone are static, so they render live. The toolbar's
 * source labels are static too, only the counts wait. The wall uses neutral
 * square tiles because an account's real aspect ratios are unknown here.
 */
export function AssetsSkeleton() {
  return (
    <PageShell className="px-4">
      <AssetsHeader />
      <AssetsDropZone />

      <div aria-hidden="true" data-assets-skeleton>
        <div className="flex flex-wrap items-center gap-2 py-2 sm:mt-4">
          <AssetsSourceFilter source="all" loading />
        </div>

        <div className="mt-3 flex flex-col gap-7">
          {Array.from({ length: SKELETON_GROUPS }, (_, group) => (
            <section key={group}>
              <div className="sticky top-12 z-20 -mx-1 flex h-8 items-center gap-2 bg-background px-1 backdrop-blur">
                <Skeleton className="h-3 w-12 rounded" />
                <Skeleton className="h-2.5 w-3 rounded" />
              </div>

              <div className="relative mt-2 columns-2 gap-2.5 sm:columns-3 lg:columns-4 xl:columns-6">
                {Array.from({ length: 12 }, (_value, index) => (
                  <Skeleton
                    key={index}
                    className="mb-2.5 aspect-square break-inside-avoid rounded-lg border border-transparent"
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
