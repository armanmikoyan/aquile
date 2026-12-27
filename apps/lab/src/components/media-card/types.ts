import type { MediaItem } from "@/lib/media/types";
export type MediaCardProps = {
  item: MediaItem;
  className?: string;
  aspect?: string;
  fill?: boolean;
  priority?: boolean;
  /** Show the card-shaped shimmer until the media is ready. */
  skeleton?: boolean;
  /** Current like state; omit to hide the heart. */
  showRecreate?: boolean;
  favorite?: boolean;
  /** Called optimistically and again if the server rejects the like. */
  onFavoriteChange?: (favorite: boolean) => void;
};

export type MediaCardItemProps = {
  item: MediaItem;
};

export type MediaCardMediaProps = MediaCardItemProps & {
  priority: boolean;
  skeleton?: boolean;
  onError: () => void;
};

export type MediaCardOverlayProps = MediaCardItemProps & {
  loaded: boolean;
  showRecreate?: boolean;
  favorite?: boolean;
  onFavoriteChange?: (favorite: boolean) => void;
};
