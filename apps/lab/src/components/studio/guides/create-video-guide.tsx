"use client";

import { PauseIcon, PlayIcon } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import { useReducedMotion } from "motion/react";
import { useState } from "react";
import { useVideoPlayer } from "@/components/video-player/hooks";

const references = [
  ["violet", "Fighter in blue"],
  ["gold", "Hooded fighter"],
  ["gloves", "Violet and gold gloves"],
] as const;

export function CreateVideoGuide({ title }: { title: string }) {
  const [paused, setPaused] = useState<boolean>();
  const reduced = useReducedMotion();
  const stopped = paused ?? !!reduced;
  const { videoRef, failed, setFailed } = useVideoPlayer(stopped);
  const Control = stopped ? PlayIcon : PauseIcon;

  return (
    <section className="flex flex-1 flex-col items-center justify-center rounded-lg bg-surface px-3 py-4 text-center sm:p-6">
      <h2 className="section-title">{title}</h2>
      <p className="mt-1 max-w-md text-balance text-xs leading-relaxed text-muted-foreground">
        Add reference images for the fighters and their gloves, then describe how they move.
      </p>
      <div className="relative mt-4 aspect-video w-full max-w-lg overflow-hidden rounded-xl">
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
      <figure className="mt-3 w-full max-w-[328px]">
        <figcaption className="mb-2 text-label text-muted-foreground">Reference assets</figcaption>
        <div className="mx-auto grid max-w-[268px] grid-cols-3 gap-2 sm:max-w-none">
          {references.map(([id, alt]) => (
            <Image
              key={id}
              src={`/studio/guides/bridge-${id}.webp`}
              width={104}
              height={104}
              unoptimized
              alt={alt}
              className="aspect-square w-full rounded-lg object-cover"
            />
          ))}
        </div>
      </figure>
    </section>
  );
}
