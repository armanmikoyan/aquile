"use client";

import { useState } from "react";
import { FilmStripIcon, PauseIcon, PlayIcon, SlidersHorizontalIcon, TextTIcon } from "@phosphor-icons/react/ssr";
import { useVideoPlayer } from "@/components/video-player/hooks";
import { TASK_GUIDES } from "./guide-constants";

// Times in create-video.mp4. When paused, jump to the completed step so the example is readable.
const chapters = [
  {
    title: "Describe",
    icon: TextTIcon,
    start: 0,
    still: 3.2,
    detail: "Name the subject and action, then describe how the camera moves.",
  },
  {
    title: "Set up",
    icon: SlidersHorizontalIcon,
    start: 4.5,
    still: 7.7,
    detail: "Choose a model, duration, aspect ratio and resolution.",
  },
  {
    title: "Result",
    icon: FilmStripIcon,
    start: 9,
    still: 11.6,
    detail: "Select Generate video. Find your clip in My generations.",
  },
];

export function CreateVideoGuide({ title }: { title: string }) {
  const [chapter, setChapter] = useState(0);
  const [paused, setPaused] = useState<boolean>();
  const { videoRef, stopped, failed, setFailed } = useVideoPlayer(paused);
  const Control = stopped ? PlayIcon : PauseIcon;
  const label = stopped ? "Play walkthrough" : "Pause walkthrough";

  function seek(index: number) {
    const video = videoRef.current;
    if (video && !failed) video.currentTime = stopped ? chapters[index].still : chapters[index].start;
    setChapter(index);
  }

  return (
    <section className="mx-auto flex w-full flex-1 flex-col justify-center rounded-lg bg-surface px-3 py-4 text-center sm:p-6">
      <div className="relative mx-auto w-full max-w-2xl">
        <header className="px-10">
          <h2 className="section-title">{title}</h2>
          <p className="mb-4 mt-1 text-xs leading-relaxed text-muted-foreground">{TASK_GUIDES.text_to_video.body}</p>
          {!failed && (
            <button
              type="button"
              aria-label={label}
              title={label}
              onClick={() => setPaused(!stopped)}
              className="absolute right-0 top-0 grid size-9 cursor-pointer place-items-center rounded-lg bg-surface-raised text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-brand"
            >
              <Control aria-hidden weight="fill" className="size-4" />
            </button>
          )}
        </header>
        <video
          ref={videoRef}
          className="aspect-video w-full rounded-xl bg-background object-cover"
          aria-label="Create Video walkthrough"
          src="/studio/guides/create-video.mp4"
          poster="/studio/guides/create-video.webp"
          muted
          playsInline
          loop
          preload="metadata"
          disablePictureInPicture
          onError={() => setFailed(true)}
          onTimeUpdate={(event) => {
            const time = event.currentTarget.currentTime;
            setChapter(chapters.findLastIndex((step) => time >= step.start));
          }}
        />
        <div role="group" aria-label="Walkthrough chapters" className="mx-auto mt-3 grid max-w-md grid-cols-3 gap-1.5">
          {chapters.map(({ title: name, icon: Icon }, index) => (
            <button
              key={name}
              type="button"
              aria-pressed={chapter === index}
              onClick={() => seek(index)}
              className="flex h-control cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-surface-inset text-label font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand aria-pressed:bg-brand/10 aria-pressed:text-brand"
            >
              <Icon aria-hidden className="size-4" weight="bold" />
              {name}
            </button>
          ))}
        </div>
        <div className="mx-auto mt-3 grid max-w-lg text-balance text-xs leading-relaxed text-muted-foreground">
          {chapters.map(({ title: name, detail }, index) => (
            <p key={name} className="col-start-1 row-start-1 aria-hidden:invisible" aria-hidden={chapter !== index}>
              {detail}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
