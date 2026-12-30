import { MediaSkeleton } from "@/components/media-skeleton";
import { SectionHeader } from "@/components/section-header";
import { SectionMore } from "@/components/section-more";
import { isFeaturedVideo, VIDEO_GRID_CELLS, VIDEO_GRID_CLASS } from "../video-grid";
import { HOME_COPY } from "./constants";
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
          <div className={`${VIDEO_GRID_CLASS} -mx-[calc(.75rem-var(--spacing-gallery))] sm:mx-0`}>
            {cells.map((item, index) =>
              item ? (
                <HomeMediaTile
                  key={item.id}
                  item={item}
                  sizes={isFeaturedVideo(index) ? "(min-width: 640px) 33vw, 100vw" : "(min-width: 640px) 33vw, 50vw"}
                  ratio={null}
                  className={VIDEO_GRID_CELLS[index]}
                />
              ) : (
                <div
                  key={index}
                  className={`relative overflow-hidden rounded-sm sm:rounded-xl ${VIDEO_GRID_CELLS[index]}`}
                >
                  <MediaSkeleton />
                </div>
              ),
            )}
          </div>
          <SectionMore href="/explore?kind=video" label={HOME_COPY.videos.action} />
        </div>
      </div>
    </section>
  );
}
