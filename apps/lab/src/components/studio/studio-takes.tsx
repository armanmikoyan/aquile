"use client";

import { Link } from "@/components/link";
import {
  ArrowUpRightIcon as ArrowUpRight,
  CheckIcon as Check,
  CircleNotchIcon as LoaderCircle,
  WarningIcon as TriangleAlert,
} from "@phosphor-icons/react/ssr";
import { MediaPoster } from "@/components/media-poster";
import { MediaPageRetry } from "@/components/assets/media-page-retry";
import { useMarkMediaLoaded, useMediaLoaded } from "@/components/media-cache";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { cn } from "cn";
import { GENERATIONS_PAGE_SIZE, STUDIO_COPY } from "./constants";
import type { StudioRender, StudioScopedProps } from "./types";

function renderTitle(render: StudioRender) {
  return render.prompt || STUDIO_COPY.preview.output.untitled;
}

function RenderThumb({ render, onLoad }: { render: StudioRender; onLoad: () => void }) {
  if (render.output) {
    return (
      <MediaPoster
        item={render.output}
        alt={renderTitle(render)}
        sizes="200px"
        className="opacity-90 transition-opacity duration-300 group-hover:opacity-100"
        onLoad={onLoad}
        onError={onLoad}
      />
    );
  }

  if (render.status === "failed") {
    return (
      <span className="grid size-full place-items-center bg-destructive/8 text-destructive">
        <TriangleAlert weight="bold" className="size-5" />
      </span>
    );
  }

  return (
    <span className="grid size-full place-items-center bg-surface-raised text-muted-foreground">
      <LoaderCircle weight="bold" className="size-5 animate-spin motion-reduce:animate-none" />
    </span>
  );
}

function StudioTake({ render, active, onSelect }: { render: StudioRender; active: boolean; onSelect: () => void }) {
  const outputId = render.output?.id;
  const remembered = useMediaLoaded(outputId);
  const markLoaded = useMarkMediaLoaded();
  const loaded = !render.output || remembered;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={renderTitle(render)}
      aria-pressed={active}
      className={cn(
        "group relative aspect-3/4 overflow-hidden rounded-lg bg-surface-raised text-left transition-[opacity,transform] duration-200 motion-reduce:transition-none",
        active && "ring-2 ring-ring/20",
      )}
    >
      <RenderThumb render={render} onLoad={() => markLoaded(outputId)} />
      {loaded ? (
        <>
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background/85 via-background/25 to-transparent" />
          {active ? (
            <span className="absolute right-1.5 top-1.5 grid size-4 place-items-center rounded-full bg-foreground text-background">
              <Check weight="bold" className="size-2.5" />
            </span>
          ) : null}
        </>
      ) : null}
    </button>
  );
}

export function StudioTakes({ studio: { renders, activeRenderId, selectRender, historyPage } }: StudioScopedProps) {
  const { cursor, loading, retry, loadMore } = historyPage;
  const sentinelRef = useInfiniteScroll(loadMore, {
    enabled: Boolean(cursor) && !loading && !retry,
    rearmOn: cursor,
  });

  if (renders.length === 0 && !cursor) return null;

  return (
    <div className="mt-7">
      <div className="flex items-center justify-between">
        <span className="text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          {STUDIO_COPY.takes.title}
        </span>
        <Link
          href="/assets"
          className="flex items-center gap-1 text-[0.625rem] font-medium uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground"
        >
          {STUDIO_COPY.takes.viewAll}
          <ArrowUpRight weight="bold" className="size-2.5" />
        </Link>
      </div>
      <div className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
        {renders.map((render) => (
          <StudioTake
            key={render.id}
            render={render}
            active={activeRenderId === render.id}
            onSelect={() => selectRender(render.id)}
          />
        ))}
        {loading
          ? Array.from({ length: GENERATIONS_PAGE_SIZE }, (_, index) => (
              <div
                key={`loading-${index}`}
                aria-hidden="true"
                data-generation-skeleton
                className="skeleton-pulse aspect-3/4 rounded-lg bg-surface-raised"
              />
            ))
          : null}
      </div>
      {loading ? <span className="sr-only">{STUDIO_COPY.takes.loading}</span> : null}
      {retry ? (
        <MediaPageRetry onRetry={retry} />
      ) : cursor ? (
        <div ref={sentinelRef} className="mt-3 flex h-8 items-center justify-center" />
      ) : null}
    </div>
  );
}
