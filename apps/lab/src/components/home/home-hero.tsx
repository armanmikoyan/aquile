import { Suspense } from "react";
import { MediaSkeleton } from "@/components/media-skeleton";
import { HomeComposer } from "./home-composer";
import { VideoWall } from "@/components/video-wall";
import type { HomeHeroProps } from "./types";

export function HomeHero({ wallColumns = [], loading }: HomeHeroProps) {
  return (
    <section className="relative h-[calc(100svh-3rem)] min-h-130 overflow-hidden">
      {loading ? <MediaSkeleton /> : <VideoWall columns={wallColumns} />}
      <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-4 md:pb-5">
        {!loading && (
          <Suspense fallback={null}>
            <HomeComposer />
          </Suspense>
        )}
      </div>
    </section>
  );
}
