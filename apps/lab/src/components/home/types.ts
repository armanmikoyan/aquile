import type { ModelOption } from "@/lib/catalog/types";
import type { MediaItem } from "@/lib/media/types";
import type { SitePayload } from "@/lib/site/types";

export type HomeMediaTileProps = {
  item: MediaItem;
  className?: string;
  sizes?: string;
  showCost?: boolean;
  /** Stream the lighter wall encode, which the hero has cached. */
  compact?: boolean;
  /** Force one ratio so every tile in a section keeps the rows aligned. `null` lets the grid row set the height. */
  ratio?: string | null;
  /** Show the medium label over the tile. */
  showBadges?: boolean;
};

export type HomeSectionProps = {
  loading?: boolean;
  items?: MediaItem[];
};

export type HomePricingProps = {
  loading?: boolean;
  items?: MediaItem[];
  pricingPoints?: string[];
};

export type HomeProps = {
  site: Promise<SitePayload>;
  initialModels: ModelOption[];
};
