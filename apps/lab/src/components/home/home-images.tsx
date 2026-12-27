import { MediaSkeleton } from "@/components/media-skeleton";
import { SectionHeader } from "@/components/section-header";
import { SectionMore } from "@/components/section-more";
import { HOME_COPY, IMAGE_GRID_CELLS } from "./constants";
import { HomeMediaTile } from "./home-media-tile";
import type { HomeSectionProps } from "./types";

export function HomeImages({ loading, items = [] }: HomeSectionProps) {
  const cells = loading ? IMAGE_GRID_CELLS.map(() => null) : items.slice(0, IMAGE_GRID_CELLS.length);

  return (
    <section>
      <div className="w-full px-page sm:px-4 pt-6 sm:pt-8 lg:pt-12">
        <SectionHeader
          title={
            <>
              {HOME_COPY.images.titleBefore}
              {HOME_COPY.images.titleAccent}
              {HOME_COPY.images.titleAfter}
            </>
          }
          size="display"
          description={HOME_COPY.images.description}
          className="mb-4 sm:mb-6"
        />

        <div className="relative">
          <div className="-mx-[calc(.75rem-var(--spacing-gallery))] overflow-hidden sm:mx-0 lg:aspect-[14/5] lg:max-h-[60rem] lg:w-full">
            <div className="grid grid-cols-2 auto-rows-[12rem] gap-gallery sm:gap-2 md:auto-rows-[16rem] lg:h-full lg:auto-rows-auto lg:grid-cols-14 lg:grid-rows-2">
              {cells.map((item, index) =>
                item ? (
                  <HomeMediaTile
                    key={`${item.id}-${index}`}
                    item={item}
                    sizes={
                      index % 5 === 1 || index % 5 === 3
                        ? "(min-width: 1024px) 29vw, 50vw"
                        : "(min-width: 1024px) 15vw, 50vw"
                    }
                    ratio={null}
                    className={`h-full ${IMAGE_GRID_CELLS[index]}`}
                  />
                ) : (
                  <div
                    key={index}
                    className={`relative h-full overflow-hidden rounded-sm sm:rounded-xl ${IMAGE_GRID_CELLS[index]}`}
                  >
                    <MediaSkeleton />
                  </div>
                ),
              )}
            </div>
          </div>
          <SectionMore href="/explore?kind=image" label={HOME_COPY.images.action} />
        </div>
      </div>
    </section>
  );
}
