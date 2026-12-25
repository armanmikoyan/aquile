import { Skeleton } from "@/ui/skeleton";
import { cn } from "cn";
import { PageShell } from "@/ui/page-shell";
import { EXPLORE_BOARD_CLASS, EXPLORE_BOARD_SLOTS } from "./constants";
import { ExploreHeader } from "./explore-header";

/**
 * The header is static and renders live. The toolbar owns the counts and the
 * filters, so the whole section waits, followed by the board.
 */
export function ExploreSkeleton() {
  return (
    <PageShell>
      <ExploreHeader />

      <div aria-hidden="true">
        <div className="sticky top-12 z-20 -mx-page px-page py-2 sm:py-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton className="h-10 w-full rounded-lg border border-transparent sm:h-9 sm:w-44 lg:h-8" />
            <Skeleton className="h-9 w-full min-w-0 rounded-lg border border-transparent sm:flex-1 md:flex-none md:w-47.5 lg:h-8" />
          </div>
        </div>

        <div className="max-sm:-mx-[calc(.75rem-var(--spacing-gallery))] pt-1">
          <div className="sr-only">
            <Skeleton className="h-3 w-16 rounded" />
          </div>

          <div
            className={EXPLORE_BOARD_CLASS}
            style={{ aspectRatio: "12 / 12", gridTemplateRows: "repeat(12, minmax(0, 1fr))" }}
          >
            {EXPLORE_BOARD_SLOTS.map((slot) => (
              <Skeleton key={slot} className={cn("rounded-sm lg:rounded-xl", slot)} />
            ))}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
