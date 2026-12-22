import { Suspense } from "react";
import { WALL_TILE_CLASS, WALL_COLUMN_VISIBILITY } from "@/components/video-wall/constants";
import { MediaSkeleton } from "@/components/media-skeleton";
import { HomeComposer } from "./home-composer";
import { VideoWall } from "@/components/video-wall";
import type { HomeHeroProps } from "./types";

export function HomeHero({ wallColumns = [], loading }: HomeHeroProps) {
  return (
    <section className="relative h-[calc(100svh-3rem-var(--consent-height,0px))] min-h-90 md:min-h-130 overflow-hidden">
      {loading ? (
        <div aria-hidden className="flex gap-2 px-4">
          {WALL_COLUMN_VISIBILITY.map((visibility, index) => (
            <div key={index} className={`flex min-w-0 flex-1 flex-col gap-2 ${visibility}`}>
              {[0, 1, 2].map((tile) => (
                <div key={tile} className={WALL_TILE_CLASS}>
                  <MediaSkeleton />
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <VideoWall columns={wallColumns} />
      )}
      <div className="absolute inset-x-0 bottom-0 z-10 px-2 pb-2 sm:px-4 md:pb-5">
        {!loading && (
          <Suspense fallback={null}>
            <HomeComposer />
          </Suspense>
        )}
      </div>
    </section>
  );
}
