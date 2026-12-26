"use client";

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
  return (
    <div className="absolute inset-0">
      <MediaPoster
        item={item}
        alt=""
        sizes="(min-width: 1024px) 340px, (min-width: 640px) 33vw, 100vw"
        className="motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-linear-to-t from-background via-background/65 to-transparent" />
      <MediaKindBadge kind={item.kind} className="absolute right-3 top-3" />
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
            <Button asChild size="cta" className="lg:h-11">
              <Link href="/create/video">
                <Clapperboard weight="bold" className="size-4.5" />
                {GENERATE_EMPTY_ACTIONS.video}
              </Link>
            </Button>
            <Button asChild variant="secondary" size="cta" className="lg:h-11">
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
            <h2 className="section-title">{GENERATE_EMPTY_ACTIONS.trendingLabel}</h2>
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

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {trending.map((item) => (
              <Link
                key={item.id}
                href={`/create/${item.kind}?prompt=${encodeURIComponent(item.prompt)}`}
                className="group relative flex min-h-36 flex-col justify-end overflow-hidden rounded-xl bg-surface-raised p-4 focus-visible:ring-2 focus-visible:ring-foreground sm:min-h-52"
              >
                <TrendingMedia item={item} />
                <div className="relative flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="wrap-anywhere text-sm font-semibold text-foreground">{item.title}</p>
                    <p className="mt-1 line-clamp-2 wrap-anywhere text-xs leading-relaxed text-foreground/80">
                      {item.prompt}
                    </p>
                  </div>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-background/70 text-foreground group-hover:bg-brand group-hover:text-brand-foreground">
                    <ArrowUpRight aria-hidden className="size-4" weight="bold" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
