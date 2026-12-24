import type { ModelOption } from "@/lib/catalog/types";
import type { MediaItem } from "@/lib/media/types";
import type { SitePayload } from "@/lib/site/types";

export type HomeMediaTileProps = {
  item: MediaItem;
  className?: string;
  sizes?: string;
  /** Force one ratio so every tile in a section keeps the rows aligned. `null` lets the grid row set the height. */
  ratio?: string | null;
};

export type HomeSectionProps = {
  loading?: boolean;
  items?: MediaItem[];
};

export type HomePromoProps = {
  models: readonly ModelOption[];
};

export type HomeProps = {
  site: Promise<SitePayload>;
  initialModels: ModelOption[];
};
