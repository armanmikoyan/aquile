import type { CSSProperties } from "react";
import { aspectRatioNumber } from "@/lib/site/utils";
import { MediaSkeleton } from "@/components/media-skeleton";
import { SectionHeader } from "@/components/section-header";
import { SectionMore } from "@/components/section-more";
import { HOME_COPY, IMAGE_GRID_CELLS } from "./constants";
import { HomeMediaTile } from "./home-media-tile";
import type { HomeSectionProps } from "./types";

// Allocate each row by aspect ratio. Flex distributes the rounding remainder.
function rowWidths(ratios: number[], sizes: number[]) {
  let start = 0;
  const repeats = Math.ceil(ratios.length / sizes.reduce((sum, size) => sum + size, 0));
  return Array.from({ length: repeats }, () => sizes)
    .flat()
    .flatMap((size) => {
      const row = ratios.slice(start, start + size);
      start += size;
      const total = row.reduce((sum, ratio) => sum + ratio, 0);
      return row.map((ratio) => `calc((100% - ${row.length - 1} * var(--gap)) * ${ratio / total} - 0.1px)`);
    });
}

export function HomeImages({ loading, items = [] }: HomeSectionProps) {
  const cells = loading ? IMAGE_GRID_CELLS.map(() => null) : items.slice(0, IMAGE_GRID_CELLS.length);

  const aspects = cells.map((item, index) => item?.aspect ?? IMAGE_GRID_CELLS[index]);
  const ratios = aspects.map(aspectRatioNumber);
  const mobile = rowWidths(ratios, [2]);
  const tablet = rowWidths(ratios, [3, 4, 3]);
  const desktop = rowWidths(ratios, [5]);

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
            <div className="flex flex-wrap [--gap:var(--spacing-gallery)] sm:[--gap:0.5rem] gap-(--gap)">
              {cells.map((item, index) => (
                <div
                  key={item?.id ?? index}
                  className="relative min-w-0 grow basis-(--phone-row) sm:basis-(--tablet-row) lg:basis-(--desktop-row)"
                  style={
                    {
                      aspectRatio: aspects[index],
                      "--phone-row": mobile[index],
                      "--tablet-row": tablet[index],
                      "--desktop-row": desktop[index],
                    } as CSSProperties
                  }
                >
                  {item ? (
                    <HomeMediaTile item={item} ratio={null} className="h-full" />
                  ) : (
                    <div className="relative h-full overflow-hidden rounded-sm sm:rounded-xl">
                      <MediaSkeleton />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <SectionMore href="/explore?kind=image" label={HOME_COPY.images.action} />
        </div>
      </div>
    </section>
  );
}
