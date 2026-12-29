"use client";

import { PauseIcon, PlayIcon } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import { useReducedMotion } from "motion/react";
import { useState } from "react";
import { useVideoPlayer } from "@/components/video-player/hooks";

const references = [
  ["violet", "Fighter in blue"],
  ["gloves", "Violet and gold gloves"],
  ["gold", "Hooded fighter"],
] as const;

export function CreateVideoPreview() {
  const reduced = useReducedMotion();
  return (
    <div className="relative size-full">
      <video
        className="absolute inset-x-0 top-0 h-[79%] w-full rounded-2xl object-cover"
        muted
        loop
        playsInline
        autoPlay={!reduced}
        preload="none"
        poster="/studio/guides/bridge-strike.webp"
        src="/studio/guides/bridge-duel.mp4"
      />
      <div className="absolute inset-x-[2%] top-[80%] grid -translate-y-1/2 grid-cols-3 gap-[2.75%] drop-shadow-lg">
        {references.map(([id]) => (
          <Image
            key={id}
            src={`/studio/guides/bridge-${id}.webp`}
            width={60}
            height={60}
            unoptimized
            alt=""
            className="pointer-events-auto aspect-[5/3] w-full translate-y-[24%] rounded-md object-cover shadow-lg shadow-black/60 hover:z-10 first:-rotate-12 nth-2:rotate-8 last:-rotate-8 motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:scale-105"
          />
        ))}
      </div>
    </div>
  );
}

export function CreateVideoGuide({ title }: { title: string }) {
  const [paused, setPaused] = useState<boolean>();
  const reduced = useReducedMotion();
  const stopped = paused ?? !!reduced;
  const { videoRef, failed, setFailed } = useVideoPlayer(stopped);
  const Control = stopped ? PlayIcon : PauseIcon;

  return (
    <section className="flex flex-1 flex-col items-center justify-center rounded-lg bg-surface px-3 py-4 text-center sm:p-6">
      <h2 className="section-title">{title}</h2>
      <p className="mt-1 max-w-md text-balance text-xs leading-relaxed text-muted-foreground lg:mt-2 lg:max-w-xl">
        Describe the scene and motion in your prompt. Add reference images to guide the look, or set the first and last
        frames.
      </p>
      <div className="relative mt-4 aspect-video w-full max-w-lg shrink-0 overflow-hidden rounded-xl lg:mt-6 lg:max-w-[clamp(32rem,72dvh,46rem)]">
        <video
          ref={videoRef}
          className="size-full"
          muted
          loop
          playsInline
          preload="none"
          disablePictureInPicture
          aria-label="Two fighters duel on a stone bridge"
          poster="/studio/guides/bridge-strike.webp"
          src="/studio/guides/bridge-duel.mp4"
          onError={() => setFailed(true)}
        />
        {!failed && (
          <button
            type="button"
            aria-label={stopped ? "Play video" : "Pause video"}
            onClick={() => setPaused(!stopped)}
            className="absolute right-2 bottom-2 grid size-9 cursor-pointer place-items-center rounded-lg bg-black/50 text-white hover:bg-black/70 focus-visible:outline-brand"
          >
            <Control aria-hidden weight="fill" className="size-4" />
          </button>
        )}
      </div>
      <div className="mt-4 grid w-full max-w-lg grid-cols-3 px-3 pb-6 lg:mt-5 lg:max-w-[clamp(32rem,72dvh,46rem)] lg:pb-10">
        {references.map(([id, alt]) => (
          <figure
            key={id}
            className="min-w-0 first:translate-x-[6%] first:translate-y-[4%] first:-rotate-9 nth-2:z-10 nth-2:translate-y-[14%] nth-2:rotate-4 last:-translate-x-[5%] last:-rotate-3"
          >
            <Image
              src={`/studio/guides/bridge-${id}.webp`}
              width={166}
              height={166}
              unoptimized
              alt={alt}
              className="aspect-square w-full rounded-lg object-cover"
            />
          </figure>
        ))}
      </div>
    </section>
  );
}
