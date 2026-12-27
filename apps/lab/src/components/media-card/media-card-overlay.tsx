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
      {prompt ? (
        <Button
          asChild
          variant="subtle"
          className="absolute bottom-2 inset-x-2 z-10 bg-brand/75 text-brand-foreground backdrop-blur-md hover:bg-brand/90 hover:text-brand-foreground opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 [@media(hover:none)]:hidden"
        >
          <Link href={rebuildHref(item, prompt)}>
            <ArrowCounterClockwiseIcon aria-hidden />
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
