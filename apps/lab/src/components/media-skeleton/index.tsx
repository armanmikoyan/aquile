import { cn } from "cn";
import { Skeleton } from "@/ui/skeleton";

/** The blank frame a media surface shows until its image or first video frame is ready. */
export function MediaSkeleton({ className }: { className?: string }) {
  return <Skeleton data-media-skeleton className={cn("absolute inset-0", className)} />;
}
