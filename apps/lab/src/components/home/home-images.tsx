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
      <div className="w-full px-3 pt-7 sm:px-5 sm:pt-16">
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
          className="mb-6"
        />

        <div className="relative">
          <div className="overflow-hidden lg:aspect-16/9 lg:max-h-[60rem] lg:w-full">
            <div className="grid grid-cols-2 auto-rows-[12rem] gap-2 md:auto-rows-[16rem] lg:h-full lg:auto-rows-auto lg:grid-cols-12 lg:grid-rows-10">
              {cells.map((item, index) =>
                item ? (
                  <HomeMediaTile
                    key={`${item.id}-${index}`}
                    item={item}
                    sizes={index >= 4 ? "50vw" : "(min-width: 1024px) 25vw, 50vw"}
                    ratio={null}
                    className={`h-full ${IMAGE_GRID_CELLS[index]}`}
                  />
                ) : (
                  <div key={index} className={`relative h-full overflow-hidden rounded-xl ${IMAGE_GRID_CELLS[index]}`}>
                    <MediaSkeleton />
                  </div>
                ),
              )}
            </div>
          </div>
          <SectionMore href="/explore" label={HOME_COPY.images.action} />
        </div>
      </div>
    </section>
  );
}
