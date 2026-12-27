"use client";

import { Link } from "@/components/link";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react/ssr";
import { cleanPrompt, rebuildHref } from "@/components/media-viewer/recreate";
import { MEDIA_VIEWER_COPY } from "@/components/media-viewer/constants";
import { Button } from "@/ui/button";
import { assetKey } from "@/lib/media/utils";
import { useState } from "react";
import { cn } from "cn";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { MediaPoster } from "@/components/media-poster";
import { useMediaViewer } from "@/components/media-viewer";
import { useMediaLoaded } from "@/components/media-cache";
import type { AssetTileProps } from "./types";

export function AssetTile({ asset, favorite, onFavoriteChange, onSelect }: AssetTileProps) {
  const prompt = cleanPrompt(asset.prompt).trim();
  const remembered = useMediaLoaded(assetKey(asset));

  const { openMedia } = useMediaViewer();
  const [failed, setFailed] = useState(false);
  const loaded = asset.kind === "audio" || remembered || failed;

  return (
    <div className="group relative overflow-hidden rounded-lg border border-transparent">
      <div className="relative w-full overflow-hidden rounded-lg" style={{ aspectRatio: asset.aspect }}>
        <MediaPoster
          item={asset}
          alt={asset.title}
          className="opacity-90 transition-opacity duration-300 group-hover:opacity-100"
          onError={() => setFailed(true)}
        />
        <button
          type="button"
          aria-label={onSelect ? `Choose ${asset.title}` : `View ${asset.title}`}
          onClick={() => (onSelect ? onSelect(asset) : openMedia(asset, { favorite }))}
          className={cn(
            "absolute inset-0 z-[1] rounded-lg focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:ring-inset focus-visible:outline-none",
            onSelect ? "cursor-pointer" : "cursor-zoom-in",
          )}
        />
        {loaded ? (
          <div
            className={`pointer-events-auto absolute right-2 top-2 z-10 transition-opacity duration-200 ${
              favorite
                ? "opacity-100"
                : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
            }`}
          >
            <FavoriteButton assetId={assetKey(asset)} item={asset} favorite={favorite} onChange={onFavoriteChange} />
          </div>
        ) : null}
      </div>
      {!onSelect && prompt ? (
        <Button asChild variant="subtle" className="mt-1.5 w-full">
          <Link href={rebuildHref(asset, prompt)}>
            <ArrowCounterClockwiseIcon aria-hidden />
            {MEDIA_VIEWER_COPY.recreate}
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
