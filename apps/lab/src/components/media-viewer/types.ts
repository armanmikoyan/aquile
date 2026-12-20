import type { AssetGeneration as EmbeddedAssetGeneration, MediaItem } from "@/lib/media/types";

export type OpenMediaOptions = {
  favorite?: boolean;
};

export type MediaSelection = {
  item: MediaItem;
  favorite: boolean;
};

export type MediaViewerContextValue = {
  openMedia: (item: MediaItem, options?: OpenMediaOptions) => void;
};

export type MediaViewerProps = MediaSelection & {
  onClose: () => void;
};

export type MediaStageProps = {
  item: MediaItem;
  showVolume?: boolean;
};

export type GenerationInputView = EmbeddedAssetGeneration["inputs"][number] & {
  url?: string | null;
};

export type AssetGeneration = Omit<EmbeddedAssetGeneration, "inputs"> & {
  inputs: GenerationInputView[];
};

export type MediaInfoProps = {
  item: MediaItem;
  favorite: boolean;
  onFavoriteChange: (favorite: boolean) => void;
  onClose: () => void;
};
