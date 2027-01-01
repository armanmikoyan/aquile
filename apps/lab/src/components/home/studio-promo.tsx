"use client";

import Image from "next/image";
import { useId, useRef } from "react";
import { useInView } from "motion/react";
import { Link } from "@/components/link";

import type { MediaItem } from "@/lib/media/types";

type Clip = Pick<MediaItem, "src" | "poster">;

type PromoProps = { mode: "video"; clip: Clip } | { mode: "image"; clip?: never };

export function StudioPromo({ mode, clip }: PromoProps) {
  const title = mode === "video" ? "Video Studio" : "Image Studio";
  const outline = useId();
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
            className="pointer-events-none -z-20 object-cover object-[16%_center] sm:object-top"
          />
        )}
        <div
          className={clip ? "absolute inset-0 -z-10 bg-media-scrim/50" : "absolute inset-0 -z-10 bg-media-scrim/20"}
        />
        <h2
          className={`flex items-center gap-[0.24em] ${clip ? "text-[clamp(1.5rem,7.5vw,6rem)]" : "text-[clamp(1.5rem,7.5vw,6rem)] sm:text-[clamp(2rem,5vw,6rem)]"} font-semibold leading-none tracking-[-0.045em] text-media-foreground`}
        >
          <span className="size-[1.15em] shrink-0 drop-shadow-brand-glow">
            {/* Clip the original artwork to its silhouette. Coordinates use a 500-unit square. */}
            <svg aria-hidden width="0" height="0" className="absolute">
              <defs>
                <clipPath id={outline} clipPathUnits="objectBoundingBox">
                  <path
                    transform="scale(.002)"
                    d="M123 93 C177 48 236 40 307 38 L270 61 C321 44 389 56 457 9 C414 86 342 91 297 174 C359 91 409 118 480 66 Q460 110 439 132 L393 153 L425 155 L431 152 Q459 195 472 249 Q444 218 405 222 Q465 282 492 350 Q450 316 387 304 Q431 342 460 384 Q407 372 351 405 Q341 367 323 338 Q332 372 336 415 Q283 449 250 484 Q217 449 164 415 Q168 372 177 338 Q159 367 149 405 Q93 372 40 384 Q69 342 113 304 Q50 316 7 350 Q35 282 95 222 Q56 218 28 249 Q41 195 70 152 L77 155 L107 153 L61 132 Q40 110 21 66 C91 118 141 91 203 174 Q177 128 123 93Z"
                  />
                </clipPath>
              </defs>
            </svg>
            <Image
              src="/brand/quile-icon-up-to-data.png"
              alt=""
              width={256}
              height={256}
              className="size-full"
              style={{ clipPath: `url(#${outline})` }}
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
