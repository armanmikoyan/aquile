import type { MediaItem } from "@/lib/media/types";

export type FavoriteButtonProps = {
  assetId: string;
  /** The card behind the heart, kept so Favorites can show a fresh like right away. */
  item?: MediaItem;
  favorite: boolean;
  overlay?: boolean;
  className?: string;
  /** Applied immediately for the optimistic state and reverted if the server rejects it. */
  onChange: (favorite: boolean) => void;
};
