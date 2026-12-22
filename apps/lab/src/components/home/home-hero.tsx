import { Suspense, use } from "react";
import { resolveMediaItems } from "@/lib/site/utils";
import { WALL_TILE_CLASS, WALL_COLUMN_VISIBILITY } from "@/components/video-wall/constants";
import { MediaSkeleton } from "@/components/media-skeleton";
import { HomeComposer } from "./home-composer";
import { VideoWall } from "@/components/video-wall";
import type { HomeProps } from "./types";

function HomeWall({ site }: Pick<HomeProps, "site">) {
  const { entries, assets } = use(site);
  const columns = entries.home?.wallColumns.map((column) => resolveMediaItems(column, assets));
  return <VideoWall columns={columns} />;
}

function WallSkeleton() {
  return (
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
  );
}

export function HomeHero({ site, initialModels }: HomeProps) {
  return (
    <section className="relative flex min-h-[calc(100svh-3rem)] flex-col justify-end overflow-hidden @container/hero">
      <div className="absolute inset-0">
        <Suspense fallback={<WallSkeleton />}>
          <HomeWall site={site} />
        </Suspense>
      </div>
      <div className="relative z-10 px-2 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom),var(--consent-height,0px))] sm:px-4 md:pb-[max(1.25rem,env(safe-area-inset-bottom),var(--consent-height,0px))] @min-[60rem]/hero:pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <HomeComposer initialModels={initialModels} />
      </div>
    </section>
  );
}
