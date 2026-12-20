import { MediaPoster } from "@/components/media-poster";
import { VideoPlayer } from "@/components/video-player";
import { HOME_POSTER_SIZES } from "@/components/media-poster/constants";
import type { VideoWallTileProps } from "./types";

export function VideoWallTile({ item, live, preload, firstPass, priority = false }: VideoWallTileProps) {
  return (
    // Three tiles plus their two gaps must fill the hero, or the loop exposes an
    // empty band at the seam. The aspect ratio is the preferred shape; on short
    // and narrow screens this min height takes over and makes them taller.
    <div
      data-wall-tile
      className="relative aspect-[3/4] w-full min-h-[max(calc((100svh_-_4rem)/3),10.5rem)] overflow-hidden rounded-xl sm:rounded-2xl lg:aspect-[23/30]"
    >
      {/* Preload only the two columns present at every width. Lazy images in
          other columns become high priority once the browser lays them out. */}
      <MediaPoster
        item={item}
        priority={priority}
        fetchPriority={firstPass && !priority ? "high" : undefined}
        sizes={HOME_POSTER_SIZES}
        immediate
      />
      {item.kind === "video" && live ? (
        <VideoPlayer
          src={item.wallSrc ?? item.src}
          preload={preload}
          className="absolute inset-0 size-full object-cover"
        />
      ) : null}
    </div>
  );
}
