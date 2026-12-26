import type { MediaItem, MediaSourceFilter } from "@/lib/media/types";

export type AssetsDropZoneProps = {
  onUploaded?: (asset: MediaItem) => void;
};

export type MediaPageRetryProps = {
  onRetry: () => void;
};

export type AssetsToolbarProps = {
  source: MediaSourceFilter;
  counts: Record<MediaSourceFilter, number>;
  onSourceChange: (source: MediaSourceFilter) => void;
};

export type AssetGroup = {
  key: string;
  label: string;
  items: MediaItem[];
};

export type AssetsGridProps = {
  groups: AssetGroup[];
  loading?: boolean;
  favoriteIds: ReadonlySet<string>;
  onFavoriteChange: (assetId: string, favorite: boolean) => void;
  onSelect?: (asset: MediaItem) => void;
};

export type AssetTileProps = {
  asset: MediaItem;
  favorite: boolean;
  onFavoriteChange: (favorite: boolean) => void;
  onSelect?: (asset: MediaItem) => void;
};
