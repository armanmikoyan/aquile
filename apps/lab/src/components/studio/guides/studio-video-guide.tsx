"use client";

import { PauseIcon, PlayIcon } from "@phosphor-icons/react/ssr";
import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { useState } from "react";
import { VideoPlayer } from "@/components/video-player";
import { TASK_GUIDES } from "./guide-constants";

const examples = [
  {
    id: "portal",
    title: "Portal",
    prompt: "Follow an astronaut across shallow water toward a glowing portal beneath a green aurora.",
  },
  {
    id: "flyby",
    title: "Flyby",
    prompt: "Track a white starship from behind as it banks over a sandstone canyon at sunset.",
  },
  {
    id: "neon",
    title: "Neon",
    prompt: "Push in slowly as an android turns its head in the rain, neon lights reflected in its visor.",
  },
];

const path = "/studio/guides/";

export function StudioVideoGuide({ title }: { title: string }) {
  const [index, select] = useState(0);
  const [paused, setPaused] = useState<boolean>();
  const reduced = useReducedMotion();
  const stopped = paused ?? !!reduced;
  const Control = stopped ? PlayIcon : PauseIcon;
  const label = stopped ? "Play video examples" : "Pause video examples";
  const example = examples[index];
  const poster = path + example.id + ".webp";
  const player = (
    <>
      <Image fill unoptimized src={poster} alt="" className="object-cover" />
      <VideoPlayer
        key={example.id}
        src={path + example.id + ".mp4"}
        paused={stopped}
        onEnded={() => select((index + 1) % examples.length)}
        className="absolute inset-0 size-full object-cover"
      />
    </>
  );

  return (
    <section className="mx-auto flex w-full flex-1 flex-col justify-center rounded-lg bg-surface px-3 py-4 text-center sm:p-6">
      <div className="relative mx-auto w-full max-w-2xl">
        <header className="px-10">
          <h2 className="section-title">{title}</h2>
          <p className="mb-4 mt-1 text-xs leading-relaxed text-muted-foreground">{TASK_GUIDES.text_to_video.body}</p>
          <button
            type="button"
            aria-label={label}
            title={label}
            onClick={() => setPaused(!stopped)}
            className="absolute right-0 top-0 grid size-9 cursor-pointer place-items-center rounded-lg bg-surface-raised text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-brand"
          >
            <Control aria-hidden weight="fill" className="size-4" />
          </button>
        </header>
        <div className="relative aspect-video overflow-hidden rounded-xl bg-background">{player}</div>
        <div className="mx-auto mt-3 grid max-w-xs grid-cols-3 gap-2">
          {examples.map(({ id, title: name }, i) => (
            <button
              type="button"
              key={id}
              aria-label={name + " example"}
              aria-pressed={index === i}
              onClick={() => select(i)}
              className="relative aspect-video cursor-pointer overflow-hidden rounded-lg opacity-60 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-brand aria-pressed:opacity-100"
            >
              <Image fill unoptimized src={path + id + ".webp"} alt="" className="object-cover" />
              {index === i && <span className="absolute inset-x-0 bottom-0 h-1 bg-brand" />}
            </button>
          ))}
        </div>
        <p className="mx-auto mt-4 min-h-[4.5em] max-w-md text-balance text-sm font-semibold text-foreground">
          “{example.prompt}”
        </p>
      </div>
    </section>
  );
}
