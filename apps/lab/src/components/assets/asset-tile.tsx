"use client";

import { useState } from "react";
import { cn } from "cn";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { MediaPoster } from "@/components/media-poster";
import { useMediaViewer } from "@/components/media-viewer";
import { useMarkMediaLoaded, useMediaLoaded } from "@/components/media-cache";
import { MediaKindBadge } from "@/ui/media-kind-badge";
import type { AssetTileProps } from "./types";

export function AssetTile({ asset, favorite, onFavoriteChange, onSelect }: AssetTileProps) {
  const remembered = useMediaLoaded(asset.id);
  const markLoaded = useMarkMediaLoaded();
  const { openMedia } = useMediaViewer();
  const [failed, setFailed] = useState(false);
  const loaded = asset.kind === "audio" || remembered || failed;

  return (
    <div className="group relative overflow-hidden rounded-lg border border-transparent">
      <div className="relative w-full" style={{ aspectRatio: asset.aspect }}>
        <MediaPoster
          item={asset}
          alt={asset.title}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="opacity-90 transition-opacity duration-300 group-hover:opacity-100"
          skeleton={false}
          onLoad={() => markLoaded(asset.id)}
          onError={() => setFailed(true)}
        />
        <button
          type="button"
          aria-label={onSelect ? `Choose ${asset.title}` : `View ${asset.title}`}
          onClick={() => (onSelect ? onSelect(asset) : openMedia(asset, { favorite }))}
          className={cn(
            "absolute inset-0 z-[1] rounded-lg focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-inset focus-visible:outline-none",
            onSelect ? "cursor-pointer" : "cursor-zoom-in",
          )}
        />
        {loaded ? (
          <>
            <MediaKindBadge kind={asset.kind} className="absolute left-2 top-2" />
            <div
              className={`pointer-events-auto absolute right-2 top-2 z-10 transition-opacity duration-200 ${
                favorite
                  ? "opacity-100"
                  : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
              }`}
            >
              <FavoriteButton
                assetId={asset.assetId ?? asset.id}
                item={asset}
                favorite={favorite}
                onChange={onFavoriteChange}
              />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
