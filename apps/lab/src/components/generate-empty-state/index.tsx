"use client";

import { useState } from "react";
import { ArrowUpRightIcon as ArrowUpRight, FilmSlateIcon as Clapperboard, ImageIcon } from "@phosphor-icons/react/ssr";
import { Link } from "@/components/link";
import { MediaPoster } from "@/components/media-poster";
import { MediaKindBadge } from "@/components/media-card/media-kind-badge";
import type { MediaItem } from "@/lib/media/types";
import { Button } from "@/ui/button";
import { EmptyState, MediaIllustration } from "@/ui/empty-state";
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
        sizes="(min-width: 1024px) 320px, (min-width: 640px) 33vw, 100vw"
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
    <div className={className}>
      <EmptyState
        className="flex-1"
        illustration={<MediaIllustration />}
        title={copy.title}
        description={copy.description}
        action={
          <div className="grid gap-2 sm:grid-cols-2">
            <Button asChild size="cta" className="h-11">
              <Link href="/create/video">
                <Clapperboard weight="bold" className="size-4.5" />
                {GENERATE_EMPTY_ACTIONS.video}
              </Link>
            </Button>
            <Button asChild variant="secondary" size="cta" className="h-11">
              <Link href="/create/image">
                <ImageIcon weight="bold" className="size-4.5" />
                {GENERATE_EMPTY_ACTIONS.image}
              </Link>
            </Button>
          </div>
        }
      />

      {trending.length ? (
        <div className="mx-auto mt-6 w-full max-w-5xl">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl tracking-tight sm:text-2xl">{GENERATE_EMPTY_ACTIONS.trendingLabel}</h2>
            <Link
              href="/explore"
              className="group inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap text-xs text-brand transition-colors hover:text-brand-hover"
            >
              {GENERATE_EMPTY_ACTIONS.trendingAction}
              <ArrowUpRight
                weight="bold"
                className="size-3 transition-transform group-hover:-translate-y-px group-hover:translate-x-px"
              />
            </Link>
          </div>
          <p className="text-xs text-muted-foreground">{GENERATE_EMPTY_ACTIONS.trendingDescription}</p>

          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {trending.map((item) => (
              <Link
                key={item.id}
                href={`/create/video?prompt=${encodeURIComponent(item.prompt)}`}
                className="group overflow-hidden rounded-xl bg-surface p-2 transition-colors hover:bg-surface-hover"
              >
                <TrendingMedia item={item} />
                <p className="mt-2 truncate px-0.5 text-xs font-medium text-foreground">{item.title}</p>
                <p className="line-clamp-2 px-0.5 pb-0.5 text-xs leading-relaxed text-muted-foreground">
                  {item.prompt}
                </p>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
