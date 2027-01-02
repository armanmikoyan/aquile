"use client";

import Image from "next/image";
import { useRef } from "react";
import { useInView } from "motion/react";
import { cn } from "cn";
import { Link } from "@/components/link";

import type { MediaItem } from "@/lib/media/types";

type Clip = Pick<MediaItem, "src" | "poster">;

type PromoProps = { mode: "video"; clip: Clip } | { mode: "image"; clip?: never };

export function StudioPromo({ mode, clip }: PromoProps) {
  const title = mode === "video" ? "Video Studio" : "Image Studio";
  const panel = useRef<HTMLElement>(null);
  const visible = useInView(panel);
  return (
    <section ref={panel} aria-label={"Aquile " + title} className="@container mt-6 w-full px-gallery sm:px-4 sm:mt-8 lg:mt-12">
      <Link
        href={"/create/" + mode}
        aria-label={"Try Aquile " + title}
        className={cn(
          "group relative isolate flex w-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand flex-col items-center justify-center gap-5 overflow-hidden rounded-sm sm:rounded-xl bg-surface px-4 py-6 text-center sm:gap-8",
          clip ? "min-h-60 sm:aspect-[10/3]" : "aspect-[10/3] min-h-40 sm:min-h-60",
        )}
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
          <div className="pointer-events-none absolute inset-0 -z-20">
            {/* Extend the sky behind the landscape on narrow screens so both edges stay visible. */}
            <div className="absolute inset-0 bg-[url(/brand/image-studio.webp)] bg-size-[auto_200%] bg-top bg-no-repeat min-[832px]:hidden" />
            <div className="absolute inset-x-0 bottom-0 aspect-[10/3] max-[832px]:mask-t-from-75%">
              <Image src="/brand/image-studio.webp" alt="" fill unoptimized className="object-cover" />
            </div>
          </div>
        )}
        <div
          className={clip ? "absolute inset-0 -z-10 bg-media-scrim/50" : "absolute inset-0 -z-10 bg-media-scrim/20"}
        />
        <h2
          className={cn(
            "flex items-center gap-[0.24em] font-semibold leading-none tracking-[-0.045em] text-media-foreground",
            clip ? "text-[clamp(1.5rem,7.5vw,6rem)]" : "text-[length:min(6.4cqw,6rem)]",
          )}
        >
          <span className="size-[1.15em] shrink-0 drop-shadow-brand-glow">
            {/* Keep the original opaque face and mask only the outside of the high-resolution artwork. */}
            <Image
              src="/brand/quile-icon-up-to-data.png"
              alt=""
              width={256}
              height={256}
              unoptimized
              className="size-full"
              style={{ maskImage: "url(/brand/studio-outline.svg)", maskSize: "100% 100%" }}
            />
          </span>
          <span className="drop-shadow-brand-glow">Aquile {title}</span>
        </h2>
        <span className="relative inline-flex h-11 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--color-brand)_10%,var(--color-background))] px-6 text-sm font-semibold text-foreground transition-[filter] hover:brightness-125 group-focus-visible:brightness-125 sm:h-12 sm:px-8 sm:text-base">
          <span aria-hidden className="absolute inset-0 rounded-lg border border-brand/60 drop-shadow-brand-glow" />
          Try {title}
        </span>
      </Link>
    </section>
  );
}
