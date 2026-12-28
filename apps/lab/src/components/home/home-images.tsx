import { ImageRows } from "../image-rows";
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
          <div className="-mx-[calc(.75rem-var(--spacing-gallery))] sm:mx-0">
            <ImageRows
              balance
              cells={cells.map((item, index) => ({
                id: item?.id ?? String(index),
                aspect: item?.aspect ?? IMAGE_GRID_CELLS[index],
                content: item ? (
                  <HomeMediaTile item={item} ratio={null} className="h-full" />
                ) : (
                  <div className="relative h-full overflow-hidden rounded-sm sm:rounded-xl">
                    <MediaSkeleton />
                  </div>
                ),
              }))}
            />
          </div>
          <SectionMore href="/explore?kind=image" label={HOME_COPY.images.action} />
        </div>
      </div>
    </section>
  );
}
