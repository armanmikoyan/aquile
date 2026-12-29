"use client";
import { ImageRows } from "../image-rows";
import { IMAGE_GRID_CELLS } from "../home/constants";
import { ExploreToolbar } from "./explore-toolbar";
import { useExploreKind } from "./explore-kind";
import { Skeleton } from "@/ui/skeleton";
import { PageShell } from "@/ui/page-shell";
import { EXPLORE_PAGE_SIZE } from "./constants";
import { ExploreHeader } from "./explore-header";

// Match the first page of videos while the gallery loads.
const videoAspects = Array.from({ length: EXPLORE_PAGE_SIZE }, (_, index) =>
  index === 10 || index === 11 ? "9 / 16" : "16 / 9",
);

export function ExploreSkeleton() {
  const [kind, setKind] = useExploreKind("video");
  const aspects = kind === "image" ? IMAGE_GRID_CELLS : videoAspects;
  return (
    <PageShell>
      <ExploreHeader />

      <ExploreToolbar kind={kind} onKindChange={setKind} />
      <div aria-hidden="true" className="max-sm:-mx-[calc(.75rem-var(--spacing-gallery))] pt-1">
        <ImageRows
          cells={aspects.map((aspect, index) => ({
            id: String(index),
            aspect,
            content: <Skeleton className="size-full rounded-sm lg:rounded-xl" />,
          }))}
        />
      </div>
    </PageShell>
  );
}
