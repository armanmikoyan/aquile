import { assetKey } from "@/lib/media/utils";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import type { MediaCardOverlayProps } from "./types";

export function MediaCardOverlay({ item, loaded, favorite, onFavoriteChange }: MediaCardOverlayProps) {
  if (!loaded) return null;

  return (
    <div className="pointer-events-none absolute inset-0">
      {onFavoriteChange ? (
        <div
          className={`pointer-events-auto absolute right-2.5 top-2.5 z-10 transition-opacity duration-200 ${
            favorite
              ? "opacity-100"
              : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
          }`}
        >
          <FavoriteButton
            overlay
            assetId={assetKey(item)}
            item={item}
            favorite={Boolean(favorite)}
            onChange={onFavoriteChange}
          />
        </div>
      ) : null}
    </div>
  );
}
