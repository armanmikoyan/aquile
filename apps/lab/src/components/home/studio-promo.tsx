"use client";

import Image from "next/image";
import { useRef } from "react";
import { useInView } from "motion/react";
import { Link } from "@/components/link";

import type { MediaItem } from "@/lib/media/types";

type Clip = Pick<MediaItem, "src" | "poster">;

type PromoProps = { mode: "video"; clip: Clip } | { mode: "image"; clip?: never };

export function StudioPromo({ mode, clip }: PromoProps) {
  const title = mode === "video" ? "Video Studio" : "Image Studio";
  const panel = useRef<HTMLElement>(null);
  const visible = useInView(panel);
  return (
    <section ref={panel} aria-label={"Aquile " + title} className="mt-6 w-full px-gallery sm:px-4 sm:mt-8 lg:mt-12">
      <Link
        href={"/create/" + mode}
        aria-label={"Try Aquile " + title}
        className={`group relative isolate flex w-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand min-h-60 flex-col items-center justify-center gap-5 overflow-hidden rounded-sm sm:rounded-xl bg-surface px-4 py-6 text-center sm:aspect-[10/3] sm:gap-8 ${mode === "image" ? "max-sm:justify-end max-sm:gap-3 sm:pl-[36%]" : ""}`}
      >
        {clip ? (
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
        ) : (
          <Image
            src="/brand/image-studio.webp"
            alt=""
            fill
            unoptimized
            className="pointer-events-none -z-20 object-cover object-[16%_center] sm:object-center"
          />
        )}
        <div
          className={clip ? "absolute inset-0 -z-10 bg-media-scrim/50" : "absolute inset-0 -z-10 bg-media-scrim/20"}
        />
        <h2
          className={`flex items-center gap-[0.24em] ${clip ? "text-[clamp(1.5rem,7.5vw,6rem)]" : "text-[clamp(1.5rem,7.5vw,6rem)] sm:text-[clamp(2rem,5vw,6rem)]"} font-semibold leading-none tracking-[-0.045em] text-media-foreground`}
        >
          <span className="relative size-[1.15em] shrink-0 drop-shadow-brand-glow">
            {/* Back only the face in the original mark's 384 × 384 coordinate space. */}
            <svg aria-hidden viewBox="0 0 384 384" className="absolute inset-0 size-full">
              <path
                fill="black"
                d="M84 116 L92 108 Q192 170 292 108 L300 116 L322 131 L305 165 L300 224 L313 287 L267 260 L285 248 L283 274 L244 254 L217 297 L192 330 L167 297 L140 254 L101 274 L99 248 L117 260 L71 287 L84 224 L79 165 L62 131 Z"
              />
            </svg>
            <Image
              unoptimized
              src="/brand/aquile-mark.webp"
              alt=""
              width={112}
              height={112}
              className="relative size-full"
            />
          </span>
          <span className="drop-shadow-brand-glow">Aquile {title}</span>
        </h2>
        <span className="relative inline-flex h-11 items-center justify-center rounded-lg bg-background px-6 text-sm font-semibold text-foreground transition-[filter] group-hover:brightness-125 group-focus-visible:brightness-125 sm:h-12 sm:px-8 sm:text-base">
          <span
            aria-hidden
            className="absolute inset-0 rounded-lg border border-brand/60 bg-brand/5 drop-shadow-brand-glow"
          />
          Try {title}
        </span>
      </Link>
    </section>
  );
}
