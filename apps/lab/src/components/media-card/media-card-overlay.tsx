import { Link } from "@/components/link";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react/ssr";
import { cleanPrompt, rebuildHref } from "@/components/media-viewer/recreate";
import { MEDIA_VIEWER_COPY } from "@/components/media-viewer/constants";
import { Button } from "@/ui/button";
import { assetKey } from "@/lib/media/utils";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import type { MediaCardOverlayProps } from "./types";

export function MediaCardOverlay({ item, showRecreate, loaded, favorite, onFavoriteChange }: MediaCardOverlayProps) {
  if (!loaded) return null;
  const prompt = showRecreate ? cleanPrompt(item.prompt).trim() : "";

  return (
    <div className="pointer-events-none absolute inset-0">
      {showRecreate && (prompt || (item.kind !== "audio" && item.assetId)) ? (
        <Button
          asChild
          variant="line"
          className="absolute bottom-2 inset-x-2 z-10 bg-brand/65 text-brand-foreground backdrop-blur-lg hover:bg-brand/75 hover:text-brand-foreground opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 [@media(hover:none)]:hidden"
        >
          <Link href={rebuildHref(item, prompt)}>
            <ArrowCounterClockwiseIcon weight="bold" aria-hidden />
            {MEDIA_VIEWER_COPY.recreate}
          </Link>
        </Button>
      ) : null}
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
