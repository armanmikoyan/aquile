"use client";
import { ImageRows } from "../image-rows";
import { IMAGE_GRID_CELLS } from "../home/constants";
import { ExploreToolbar } from "./explore-toolbar";
import { useExploreKind } from "./explore-kind";
import { Skeleton } from "@/ui/skeleton";
import { VIDEO_GRID_CLASS } from "../video-grid";
import { PageShell } from "@/ui/page-shell";
import { FEATURED_VIDEO_SLOTS } from "./constants";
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
            <div className={VIDEO_GRID_CLASS}>
              {FEATURED_VIDEO_SLOTS.map((slot, index) => (
                <Skeleton key={index} className={`rounded-sm lg:rounded-xl ${slot}`} />
              ))}
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
