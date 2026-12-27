import { MediaSkeleton } from "@/components/media-skeleton";
import { SectionHeader } from "@/components/section-header";
import { SectionMore } from "@/components/section-more";
import { HOME_COPY, VIDEO_GRID_CELLS } from "./constants";
import { HomeMediaTile } from "./home-media-tile";
import type { HomeSectionProps } from "./types";

export function HomeVideos({ loading, items = [] }: HomeSectionProps) {
  const cells = loading ? VIDEO_GRID_CELLS.map(() => null) : items.slice(0, VIDEO_GRID_CELLS.length);

  return (
    <section>
      <div className="w-full px-page sm:px-4 pt-6 sm:pt-8 lg:pt-12">
        <SectionHeader
          title={
            <>
              {HOME_COPY.videos.titleBefore}
              {HOME_COPY.videos.titleAccent}
              {HOME_COPY.videos.titleAfter}
            </>
          }
          size="display"
          description={HOME_COPY.videos.description}
          className="mb-4 sm:mb-6"
        />

        <div className="relative">
          <div className="-mx-[calc(.75rem-var(--spacing-gallery))] overflow-hidden sm:mx-0 lg:aspect-16/9 lg:max-h-[60rem] lg:w-full">
            <div className="grid grid-cols-2 auto-rows-[10rem] gap-gallery sm:gap-2 md:grid-cols-3 md:auto-rows-[12rem] lg:h-full lg:auto-rows-auto lg:grid-cols-12 lg:grid-rows-12">
              {cells.map((item, index) =>
                item ? (
                  <HomeMediaTile
                    key={`${item.id}-${index}`}
                    item={item}
                    sizes={
                      index === 2
                        ? "(min-width: 768px) 33vw, 50vw"
                        : index === VIDEO_GRID_CELLS.length - 1
                          ? "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 100vw"
                          : undefined
                    }
                    ratio={null}
                    className={`h-full ${index === VIDEO_GRID_CELLS.length - 1 ? "col-span-2 md:col-span-1" : ""} ${VIDEO_GRID_CELLS[index]}`}
                  />
                ) : (
                  <div
                    key={index}
                    className={`relative h-full overflow-hidden rounded-sm sm:rounded-xl ${index === VIDEO_GRID_CELLS.length - 1 ? "col-span-2 md:col-span-1" : ""} ${VIDEO_GRID_CELLS[index]}`}
                  >
                    <MediaSkeleton />
                  </div>
                ),
              )}
            </div>
          </div>
          <SectionMore href="/explore?kind=video" label={HOME_COPY.videos.action} />
        </div>
      </div>
    </section>
  );
}
