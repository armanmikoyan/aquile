"use client";
import { ImageRows } from "../image-rows";
import { IMAGE_GRID_CELLS } from "../home/constants";
import { ExploreToolbar } from "./explore-toolbar";
import { useExploreKind } from "./explore-kind";
import { Skeleton } from "@/ui/skeleton";
import { cn } from "cn";
import { PageShell } from "@/ui/page-shell";
import { EXPLORE_BOARD_CLASS, EXPLORE_BOARD_SLOTS } from "./constants";
import { ExploreHeader } from "./explore-header";

export function ExploreSkeleton() {
  const [kind, setKind] = useExploreKind("video");
  return (
    <PageShell>
      <ExploreHeader />

      <ExploreToolbar kind={kind} onKindChange={setKind} />
      <div aria-hidden="true">
        <div className="max-sm:-mx-[calc(.75rem-var(--spacing-gallery))] pt-1">
          {kind === "image" ? (
            <ImageRows
              cells={IMAGE_GRID_CELLS.map((aspect, index) => ({
                id: String(index),
                aspect,
                content: <Skeleton className="size-full rounded-sm lg:rounded-xl" />,
              }))}
            />
          ) : (
            <div
              className={EXPLORE_BOARD_CLASS}
              style={{ aspectRatio: "12 / 12", gridTemplateRows: "repeat(12, minmax(0, 1fr))" }}
            >
              {EXPLORE_BOARD_SLOTS.map((slot) => (
                <Skeleton key={slot} className={cn("rounded-sm lg:rounded-xl", slot)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
