import type { MediaItem } from "@/lib/media/types";

export type MediaPosterProps = {
  item: Pick<MediaItem, "assetId" | "kind" | "title" | "poster" | "fallbackSrc"> & { id?: string; src?: string };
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
