"use client";

import { useState } from "react";
import { ArrowUpRightIcon as ArrowUpRight, FilmSlateIcon as Clapperboard, ImageIcon } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { Link } from "@/components/link";
import { MediaPoster } from "@/components/media-poster";
import { MediaKindBadge } from "@/components/media-card/media-kind-badge";
import type { MediaItem } from "@/lib/media/types";
import { Button } from "@/ui/button";
import { GENERATE_EMPTY_ACTIONS, GENERATE_EMPTY_COPY, type GenerateEmptyKind } from "./constants";

type GenerateEmptyStateProps = {
  kind: GenerateEmptyKind;
  /** A few public videos, shown with their prompts so an empty page still has a way in. */
  trending?: MediaItem[];
  className?: string;
};

function TrendingMedia({ item }: { item: MediaItem }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-lg">
      <MediaPoster
        item={item}
        alt={item.title}
        sizes="(min-width: 640px) 220px, 100vw"
        className="opacity-90 transition-opacity duration-300 group-hover:opacity-100"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
      {loaded ? (
        <>
          <div className="absolute inset-0 bg-background/40 opacity-70" />
          <MediaKindBadge kind={item.kind} className="absolute right-1.5 top-1.5" />
        </>
      ) : null}
    </div>
  );
}

export function GenerateEmptyState({ kind, trending = [], className }: GenerateEmptyStateProps) {
  const copy = GENERATE_EMPTY_COPY[kind];

  return (
    <div className={cn("rounded-xl bg-surface px-5 py-8 sm:px-6", className)}>
      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <p className="text-sm font-medium">{copy.title}</p>
        <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{copy.description}</p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button asChild size="cta-xs">
            <Link href="/create/video">
              <Clapperboard weight="bold" className="size-3.5" />
              {GENERATE_EMPTY_ACTIONS.video}
            </Link>
          </Button>
          <Button asChild variant="subtle" size="cta-xs">
            <Link href="/create/image">
              <ImageIcon weight="bold" className="size-3.5" />
              {GENERATE_EMPTY_ACTIONS.image}
            </Link>
          </Button>
        </div>

        {trending.length ? (
          <div className="mt-9 w-full text-left">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{GENERATE_EMPTY_ACTIONS.trendingLabel}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{GENERATE_EMPTY_ACTIONS.trendingDescription}</p>
              </div>
              <Link
                href="/explore"
                className="group inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                {GENERATE_EMPTY_ACTIONS.trendingAction}
                <ArrowUpRight
                  weight="bold"
                  className="size-3 transition-transform group-hover:-translate-y-px group-hover:translate-x-px"
                />
              </Link>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {trending.map((item) => (
                <Link
                  key={item.id}
                  href={`/create/video?prompt=${encodeURIComponent(item.prompt)}`}
                  className="group overflow-hidden rounded-xl bg-surface-raised p-1.5 transition-colors hover:bg-surface-hover"
                >
                  <TrendingMedia item={item} />
                  <p className="mt-2 truncate px-0.5 text-[0.8125rem] font-medium text-foreground">{item.title}</p>
                  <p className="line-clamp-2 px-0.5 pb-0.5 text-xs leading-relaxed text-muted-foreground">
                    {item.prompt}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
