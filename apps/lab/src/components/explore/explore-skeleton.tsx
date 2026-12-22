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
    <PageShell className="px-4">
      <ExploreHeader />

      <div aria-hidden="true">
        <div className="sticky top-12 z-20 -mx-4 sm:-mx-5 px-4 py-2 sm:px-5 sm:py-3">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-11 w-40 sm:w-52 rounded-lg border border-transparent lg:h-8" />
            <Skeleton className="h-11 min-w-0 rounded-lg border border-transparent flex-1 sm:w-47.5 sm:flex-none lg:h-8" />
          </div>
        </div>

        <div className="pt-1">
          <div className="sr-only">
            <Skeleton className="h-3 w-16 rounded" />
          </div>

          <div
            className={EXPLORE_BOARD_CLASS}
            style={{ aspectRatio: "12 / 12", gridTemplateRows: "repeat(12, minmax(0, 1fr))" }}
          >
            {EXPLORE_BOARD_SLOTS.map((slot) => (
              <Skeleton key={slot} className={cn("rounded-xl", slot)} />
            ))}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
