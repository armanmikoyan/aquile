"use client";

import Image from "next/image";
import { useRef } from "react";
import { useInView } from "motion/react";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { Link } from "@/components/link";
import { Button } from "@/ui/button";
import type { MediaItem } from "@/lib/media/types";

type Clip = Pick<MediaItem, "src" | "poster">;

export function VideoStudioPromo({ clip }: { clip: Clip }) {
  const panel = useRef<HTMLElement>(null);
  const visible = useInView(panel);
  return (
    <section
      ref={panel}
      aria-label="Aquile Video Studio"
      className="relative isolate w-full mt-6 flex min-h-60 flex-col items-center justify-center gap-5 overflow-hidden bg-surface px-4 py-6 text-center sm:mt-8 sm:aspect-[10/3] sm:gap-6 lg:mt-12"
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
      <svg aria-hidden width="0" height="0" className="absolute">
        <defs>
          <filter id="studio-pearl" colorInterpolationFilters="sRGB">
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncR type="table" tableValues="0.050980392156862744 0.5137254901960784 1 1" />
              <feFuncG type="table" tableValues="0.06274509803921569 0.5372549019607843 1 1" />
              <feFuncB type="table" tableValues="0.08235294117647059 0.5647058823529412 1 1" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>
      <h2 className="w-full max-w-5xl sm:w-2/3">
        <Image
          unoptimized
          src="/brand/video-studio.webp"
          alt="Aquile Video Studio"
          width={2168}
          height={490}
          className="h-auto w-full"
          style={{ filter: "url(#studio-pearl) drop-shadow(0 3px 9px #0009)" }}
        />
      </h2>
      <Button
        asChild
        size="cta"
        className="h-11 min-w-40 rounded-full border border-media-foreground bg-media-foreground pl-7 pr-1.5 text-background shadow-lg hover:bg-brand-secondary hover:border-brand-secondary sm:h-13 sm:min-w-52 sm:text-base"
      >
        <Link href="/create/video">
          <span className="flex-1 font-semibold">Try</span>
          <span className="grid size-8 place-items-center rounded-full bg-background text-brand sm:size-10">
            <ArrowRightIcon
              aria-hidden
              weight="bold"
              className="size-5 motion-safe:transition-transform motion-safe:group-hover/button:translate-x-0.5"
            />
          </span>
        </Link>
      </Button>
    </section>
  );
}
