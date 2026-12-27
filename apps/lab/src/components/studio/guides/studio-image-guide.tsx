"use client";
import Image from "next/image";
import { memo, useState } from "react";
import { PauseIcon, PlayIcon, ArrowsHorizontalIcon } from "@phosphor-icons/react/ssr";
import { useImageGuide } from "./use-image-guide";
import { RoomGuide } from "./room-guide";

const examples = [
  ["astronaut", "An astronaut in orange faces a glowing cyan portal above still water on an alien world."],
  ["villa", "A glass villa among pine trees at blue hour, warm lights reflected in the pool."],
  ["portrait", "An alpine fashion portrait with mirrored goggles and a scarlet ski jacket."],
] as const;
const path = "/studio/guides/";

function Playback({ paused, toggle }: { paused: boolean; toggle: () => void }) {
  const Icon = paused ? PlayIcon : PauseIcon;
  return (
    <button
      type="button"
      aria-label={paused ? "Play walkthrough" : "Pause walkthrough"}
      onClick={toggle}
      className="absolute right-2 top-2 z-20 grid size-10 place-items-center rounded-lg bg-black/55 text-white hover:bg-black/80"
    >
      <Icon weight="fill" className="size-4" />
    </button>
  );
}

function Examples() {
  const { stage, paused, reduced, toggle, frame, setTick, setPaused } = useImageGuide(examples.length, 4000);
  return (
    <section ref={stage}>
      <div className="relative isolate aspect-[1.75] overflow-hidden rounded-xl bg-background @sm:aspect-[2.1]">
        {examples.map(([src, prompt], index) => {
          const side = ((index - frame + 4) % 3) - 1;
          return (
            <Image
              width={623}
              height={414}
              unoptimized
              key={src}
              src={path + src + ".webp"}
              alt={prompt}
              aria-hidden={side !== 0}
              className="absolute left-[24%] top-[9%] h-[82%] w-[52%] rounded-xl object-cover shadow-xl motion-safe:transition-[transform,filter] motion-safe:duration-700"
              style={{
                objectPosition: src === "astronaut" ? "center top" : "center",
                zIndex: side ? 0 : 1,
                transform:
                  "translateX(" + side * 43 + "%) rotate(" + side * 7 + "deg) scale(" + (side ? 0.78 : 1) + ")",
                filter: side ? "brightness(.55)" : "none",
              }}
            />
          );
        })}
        {!reduced && <Playback paused={paused} toggle={toggle} />}
      </div>
      <div className="flex justify-center">
        {examples.map(([name], index) => (
          <button
            type="button"
            key={name}
            onClick={() => {
              setTick(index);
              setPaused(true);
            }}
            aria-label={"Example " + (index + 1)}
            aria-pressed={frame === index}
            className="grid size-9 place-items-center"
          >
            <span
              className={
                frame === index ? "h-1.5 w-5 rounded-full bg-brand" : "size-1.5 rounded-full bg-muted-foreground/50"
              }
            />
          </button>
        ))}
      </div>
      <p className="mx-auto min-h-[4.5em] max-w-md text-label text-muted-foreground">“{examples[frame][1]}”</p>
    </section>
  );
}

function Reference() {
  const { stage, paused, reduced, frame, setPaused, toggle } = useImageGuide(120);
  const [position, setPosition] = useState<number | null>(null);
  const split = position ?? (reduced ? 50 : Math.round(50 + 39 * Math.sin((frame * Math.PI) / 60)));
  return (
    <section ref={stage}>
      <div className="relative aspect-[3/2] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand overflow-hidden rounded-xl bg-background">
        <Image
          width={1536}
          height={1024}
          unoptimized
          className="absolute inset-0 size-full object-cover motion-safe:transition-[clip-path] motion-safe:duration-[60ms] ease-linear"
          src={path + "anime.webp"}
          alt="Anime illustration"
        />
        <Image
          width={623}
          height={414}
          unoptimized
          className="absolute inset-0 size-full object-cover motion-safe:transition-[clip-path] motion-safe:duration-[60ms] ease-linear"
          src={path + "portrait.webp"}
          alt="Original alpine portrait"
          style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 motion-safe:transition-[left] motion-safe:duration-[60ms] ease-linear w-px bg-white"
          style={{ left: split + "%" }}
        >
          <span className="absolute top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-black">
            <ArrowsHorizontalIcon />
          </span>
        </div>
        <input
          className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
          type="range"
          aria-label="Compare photo and anime"
          value={split}
          onPointerDown={() => setPaused(true)}
          onChange={(e) => {
            setPaused(true);
            setPosition(Number(e.target.value));
          }}
        />
        {!reduced && (
          <Playback
            paused={paused}
            toggle={() => {
              setPosition(null);
              toggle();
            }}
          />
        )}
      </div>
      <p className="mt-3 text-label text-muted-foreground">
        “Keep the pose and mirrored glasses. Draw the scene in anime style with crisp lines and vivid cel shading.”
      </p>
    </section>
  );
}

export const StudioImageGuide = memo(function StudioImageGuide({
  title,
  task,
}: {
  title: string;
  task: "text_to_image" | "image_to_image" | "reference_image";
}) {
  return (
    <section className="@container mx-auto flex flex-col justify-center rounded-lg bg-surface px-3 py-4 text-center sm:p-6 lg:min-h-full">
      <div className="mx-auto w-full max-w-2xl">
        <h2 className="text-base font-medium">{title}</h2>
        <p className="mb-4 mt-1 text-label text-muted-foreground">
          {task === "text_to_image"
            ? "See how each prompt shapes the result."
            : task === "image_to_image"
              ? "Select a detail to add or remove it. Use the magnifier to zoom."
              : "Drag to compare the original photo with the anime illustration."}
        </p>
        {task === "text_to_image" ? <Examples /> : task === "image_to_image" ? <RoomGuide /> : <Reference />}
      </div>
    </section>
  );
});
