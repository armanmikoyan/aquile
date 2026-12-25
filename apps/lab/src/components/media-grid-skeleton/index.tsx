import { Skeleton } from "@/ui/skeleton";
import { cn } from "cn";

const SKELETON_TILES = 12;

/**
 * The loading state for every page that renders media items. It mirrors the
 * favorites grid and card ratio so the swap does not shrink the wall.
 */
export function MediaGridSkeleton({ className, tiles = SKELETON_TILES }: { className?: string; tiles?: number }) {
  return (
    <div
      aria-hidden="true"
      data-media-grid-skeleton
      className={cn("grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4", className)}
    >
      {Array.from({ length: tiles }, (_, index) => (
        <Skeleton key={index} className="aspect-3/4 rounded-xl" />
      ))}
    </div>
  );
}
