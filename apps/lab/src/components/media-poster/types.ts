import type { MediaItem } from "@/lib/media/types";

export type MediaPosterProps = {
  /** A null item reserves the same placeholder while page metadata loads. */
  item:
    | null
    | (Pick<MediaItem, "assetId" | "kind" | "title" | "poster" | "posterSize" | "fallbackSrc"> & {
        id?: string;
        src?: string;
      });
  /** Defaults to the title for images; a video poster is decorative under its player. */
  alt?: string;
  sizes?: string;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  /** Paint the image as soon as it decodes, even before hydration. */
  immediate?: boolean;
  className?: string;
  onLoad?: () => void;
  onError?: () => void;
  /** Set false when the caller draws its own full-item skeleton. */
  skeleton?: boolean;
};
