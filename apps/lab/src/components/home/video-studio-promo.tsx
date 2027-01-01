"use client";

import Image from "next/image";
import { useRef } from "react";
import { useInView } from "motion/react";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { Link } from "@/components/link";

import type { MediaItem } from "@/lib/media/types";

type Clip = Pick<MediaItem, "src" | "poster">;

export function VideoStudioPromo({ clip }: { clip: Clip }) {
  const panel = useRef<HTMLElement>(null);
  const visible = useInView(panel);
  return (
    <section ref={panel} aria-label="Aquile Video Studio" className="mt-6 w-full sm:mt-8 lg:mt-12">
      <Link
        href="/create/video"
        aria-label="Try Aquile Video Studio"
        className="group relative isolate flex w-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand min-h-60 flex-col items-center justify-center gap-5 overflow-hidden bg-surface px-4 py-6 text-center sm:aspect-[10/3] sm:gap-8"
      >
        <video
          autoPlay
          aria-hidden
          muted
          playsInline
          preload="none"
          poster={clip.poster}
          src={visible ? clip.src : undefined}
          loop
          className="pointer-events-none absolute inset-0 -z-20 size-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-media-scrim/50" />
        <h2 className="flex items-center gap-[0.24em] text-[clamp(1.5rem,7.5vw,6rem)] font-semibold leading-none tracking-[-0.045em] text-media-foreground">
          <Image
            unoptimized
            src="/brand/aquile-mark-filled.png"
            alt=""
            width={112}
            height={112}
            className="size-[1.15em] shrink-0 drop-shadow-brand-glow"
          />
          <span className="drop-shadow-brand-glow">Aquile Video Studio</span>
        </h2>
        <span className="relative inline-flex h-11 items-center gap-3 rounded-lg bg-background px-6 text-sm font-semibold text-foreground transition-[filter] group-hover:brightness-125 group-focus-visible:brightness-125 sm:h-12 sm:px-8 sm:text-base">
          <span
            aria-hidden
            className="absolute inset-0 rounded-lg border border-brand/60 bg-brand/5 drop-shadow-brand-glow"
          />
          Try Video Studio{" "}
          <ArrowRightIcon
            aria-hidden
            weight="bold"
            className="size-5 text-brand-secondary motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
          />
        </span>
      </Link>
    </section>
  );
}
