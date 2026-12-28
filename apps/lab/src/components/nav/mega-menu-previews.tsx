import { ImageGuidePreview } from "@/components/studio/guides/studio-image-guide";
import { Link } from "@/components/link";
import { MediaPoster } from "@/components/media-poster";
import { VideoPlayer } from "@/components/video-player";
import type { MediaItem } from "@/lib/media/types";
import type { MegaMenuPreviewsProps } from "./types";

const ACTION_LABEL: Record<MediaItem["kind"], string> = {
  image: "Create image",
  video: "Create video",
  audio: "Create audio",
};

export function MegaMenuPreviews({ previews, features, active, onClose }: MegaMenuPreviewsProps) {
  const cards = features.flatMap(({ href, name, preview }) =>
    preview && preview !== "text_to_video" ? [{ href, name, preview }] : [],
  );
  if (cards.length) {
    return (
      <div className="grid auto-cols-fr grid-flow-col gap-2 p-4">
        {cards.map(({ href, name, preview }) => (
          <Link
            key={href}
            href={href}
            onClick={onClose}
            aria-label={"Open " + name + " preview"}
            className="group block min-w-0"
          >
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-surface-inset transition-[scale] duration-300 ease-out motion-safe:group-hover:scale-[1.03]">
              {active && (
                <div aria-hidden="true" className="@container pointer-events-none absolute inset-0">
                  <ImageGuidePreview task={preview} />
                </div>
              )}
            </div>
            <p className="mt-2 truncate px-0.5 text-center text-xs font-medium text-foreground">{name}</p>
          </Link>
        ))}
      </div>
    );
  }
  if (previews.length === 0) return null;

  return (
    <div className="grid grid-cols-4 gap-2 p-4">
      {previews.map((item, index) => {
        const feature = features[index];
        const createVideo = feature?.preview === "text_to_video";
        const label = index === 0 ? ACTION_LABEL[item.kind] : (feature?.name ?? ACTION_LABEL[item.kind]);

        return (
          <Link
            key={`${item.id}-${index}`}
            href={feature?.href ?? `/create/${item.kind}`}
            onClick={onClose}
            className="group block"
          >
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl transition-[scale] duration-300 ease-out group-hover:scale-[1.03]">
              {createVideo ? (
                active && (
                  <VideoPlayer
                    src="/studio/guides/create-preview.mp4"
                    poster="/studio/guides/portal.webp"
                    className="absolute inset-0 size-full object-cover"
                  />
                )
              ) : (
                <>
                  <MediaPoster
                    item={item}
                    alt={item.title}
                    className="opacity-90 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  {active && item.kind === "video" ? (
                    <VideoPlayer src={item.wallSrc ?? item.src} className="absolute inset-0 size-full object-cover" />
                  ) : null}
                  <div className="absolute inset-0 bg-background/40 opacity-70" />
                </>
              )}
            </div>
            <p className="mt-2 truncate px-0.5 text-center text-xs font-medium text-foreground">{label}</p>
          </Link>
        );
      })}
    </div>
  );
}
