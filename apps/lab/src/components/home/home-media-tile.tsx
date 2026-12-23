"use client";

import { useCallback, useState } from "react";
import { Link } from "@/components/link";
import { CoinsIcon as Coins } from "@phosphor-icons/react/ssr";
import { MediaKindBadge } from "@/components/media-card/media-kind-badge";
import { MediaPoster } from "@/components/media-poster";
import { HOME_POSTER_SIZES } from "@/components/media-poster/constants";
import { VideoPlayer } from "@/components/video-player";
import { formatUSD } from "@/lib/billing/money";
import { cn } from "cn";
import type { HomeMediaTileProps } from "./types";

export function HomeMediaTile({
  item,
  sizes = HOME_POSTER_SIZES,
  className,
  showCost = false,
  compact = false,
  ratio,
  showBadges = false,
}: HomeMediaTileProps) {
  const tileAspect = ratio === null ? undefined : (ratio ?? item.aspect);
  const [loaded, setLoaded] = useState(item.kind === "audio");

  const [nearby, setNearby] = useState(false);

  const observeTile = useCallback(
    (element: HTMLAnchorElement | null) => {
      if (item.kind !== "video" || !element) return;
      if (typeof IntersectionObserver === "undefined") {
        setNearby(true);
        return;
      }

      // Mount the player just before scrolling into view. Its own observer
      // still controls playback, so offscreen clips do not start streaming.
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          setNearby(true);
        },
        { rootMargin: "240px 0px" },
      );
      observer.observe(element);
      return () => observer.disconnect();
    },
    [item.kind],
  );

  return (
    <Link
      ref={observeTile}
      href={`/create/${item.kind}`}
      style={tileAspect ? { aspectRatio: tileAspect } : undefined}
      className={cn("group relative block w-full overflow-hidden rounded-sm sm:rounded-xl", className)}
    >
      <MediaPoster
        item={item}
        sizes={sizes}
        immediate
        fetchPriority="low"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
      {item.kind === "video" && nearby ? (
        <VideoPlayer
          src={compact ? (item.wallSrc ?? item.src) : item.src}
          className="absolute inset-0 size-full object-cover"
        />
      ) : null}

      {showBadges && loaded ? <MediaKindBadge kind={item.kind} className="absolute left-2.5 top-2.5" /> : null}

      {showCost && loaded ? (
        <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 rounded-md border border-transparent bg-background/75 px-2.5 py-2 text-sm font-normal leading-none text-foreground shadow-[0_0.125rem_0.625rem_rgba(0,0,0,0.5)] backdrop-blur-md transition-opacity duration-200 group-hover:opacity-0">
          <Coins weight="bold" className="size-3.5 text-foreground/70" aria-hidden />
          <span className="tabular-nums font-normal">{formatUSD(item.cost)}</span>
          <span className="sr-only"> to generate {item.title}</span>
        </span>
      ) : null}
    </Link>
  );
}
