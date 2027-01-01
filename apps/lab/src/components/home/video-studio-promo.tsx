"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { ArrowRightIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react/ssr";
import { Link } from "@/components/link";
import { Button } from "@/ui/button";
import type { MediaItem } from "@/lib/media/types";

type Clip = Pick<MediaItem, "src" | "poster">;

export function VideoStudioPromo({ clips }: { clips: Clip[] }) {
  const panel = useRef<HTMLElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const visible = useInView(panel);
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState<boolean>();
  const [index, setIndex] = useState(0);
  const clip = clips.length ? clips[index % clips.length] : undefined;
  const enabled = playing ?? !reduced;

  useEffect(() => {
    const video = player.current;
    if (!video || !visible || !enabled) return;
    let active = true;
    void video.play()?.catch(() => {
      if (active) setPlaying(false);
    });
    return () => {
      active = false;
      video.pause();
    };
  }, [visible, enabled, clip?.src]);

  if (!clip) return null;
  return (
    <section
      ref={panel}
      aria-label="Aquile Video Studio"
      className="relative isolate mx-page mt-6 flex min-h-60 flex-col items-center justify-center gap-6 overflow-hidden rounded-xl bg-surface px-4 py-12 text-center sm:mx-4 sm:mt-8 sm:aspect-[10/3] sm:gap-8 lg:mt-12"
    >
      <video
        ref={player}
        key={clip.src}
        aria-hidden
        muted
        playsInline
        preload="none"
        poster={clip.poster}
        src={clip.src}
        loop={clips.length === 1}
        onEnded={() => setIndex((i) => i + 1)}
        className="pointer-events-none absolute inset-0 -z-20 size-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-media-scrim/50" />
      <h2 className="flex items-center justify-center gap-[0.24em] text-[clamp(1.5rem,6vw,6rem)] font-semibold leading-none tracking-tight text-media-foreground">
        <Image
          unoptimized
          src="/brand/aquile-mark.webp"
          alt=""
          width="96"
          height="96"
          loading="lazy"
          className="size-[1.12em] shrink-0 drop-shadow-brand-glow"
        />
        Aquile Video Studio
      </h2>
      <Button
        asChild
        size="cta"
        className="min-w-36 rounded-full bg-media-foreground text-background hover:bg-media-foreground/90 sm:min-w-48"
      >
        <Link href="/create/video">
          Try <ArrowRightIcon aria-hidden weight="bold" />
        </Link>
      </Button>
      <Button
        type="button"
        variant="ghost"
        aria-label={enabled ? "Pause background video" : "Play background video"}
        onClick={() => setPlaying(!enabled)}
        className="absolute right-2 bottom-2 size-10 rounded-full bg-media-scrim/40 p-0 text-media-foreground hover:bg-media-scrim/70 sm:right-4 sm:bottom-4"
      >
        {enabled ? <PauseIcon aria-hidden weight="fill" /> : <PlayIcon aria-hidden weight="fill" />}
      </Button>
    </section>
  );
}
