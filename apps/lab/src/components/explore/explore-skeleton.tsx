"use client";
import { exploreAspect } from "./constants";
import { ImageRows } from "../image-rows";
import { IMAGE_GRID_CELLS } from "../home/constants";
import { ExploreToolbar } from "./explore-toolbar";
import { useExploreKind } from "./explore-kind";
import { Skeleton } from "@/ui/skeleton";
import { PageShell } from "@/ui/page-shell";
import { ExploreHeader } from "./explore-header";

// Match the curated opening page, including the ultrawide clips.
const videoAspects = Array.from("WPUPWUWPUWWPUW", (shape) =>
  exploreAspect(shape === "P" ? "9 / 16" : shape === "U" ? "21 / 9" : "16 / 9"),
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
          video={kind === "video"}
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
