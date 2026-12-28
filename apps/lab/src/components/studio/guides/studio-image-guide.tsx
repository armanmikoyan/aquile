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
      className="absolute right-2 top-2 z-20 grid size-10 place-items-center rounded-lg bg-media-scrim/65 text-media-foreground hover:bg-media-scrim/80"
    >
      <Icon weight="fill" className="size-4" />
    </button>
  );
}

function Examples() {
  const { stage, frame, tick, select } = useImageGuide(examples.length, 2500);
  return (
    <section ref={stage}>
      <div className="relative aspect-[1.75] [transform-style:preserve-3d] [perspective:130cqw] @sm:aspect-[2.1]">
        {examples.map(([src, prompt], index) => {
          const side = ((index - frame + 4) % 3) - 1;
          const angle = (index - tick) * 120;
          return (
            <button
              type="button"
              key={src}
              onClick={() => select(tick + (side || 1))}
              aria-label={"Example " + (index + 1)}
              aria-pressed={side === 0}
              className="absolute left-[24%] top-[9%] h-[82%] w-[52%] cursor-pointer overflow-hidden rounded-xl border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-brand motion-safe:transition-[transform,filter] motion-safe:duration-700"
              style={{
                transform: `translateZ(-24cqw) rotateY(${angle}deg) translateZ(24cqw) rotateY(${-angle}deg)`,
                filter: side ? "brightness(.55)" : "none",
              }}
            >
              <Image
                fill
                unoptimized
                src={path + src + ".webp"}
                alt={prompt}
                className="object-cover"
                style={{ objectPosition: src === "astronaut" ? "center top" : "center" }}
              />
            </button>
          );
        })}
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
          className="pointer-events-none absolute inset-y-0 motion-safe:transition-[left] motion-safe:duration-[60ms] ease-linear w-px bg-media-foreground"
          style={{ left: split + "%" }}
        >
          <span className="absolute top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-media-foreground text-media-scrim">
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
    <section className="@container mx-auto flex w-full flex-1 flex-col justify-center rounded-lg bg-surface px-3 py-4 text-center sm:p-6">
      <div className="mx-auto w-full max-w-2xl">
        <h2 className="section-title">{title}</h2>
        <p className="mb-4 mt-1 text-xs leading-relaxed text-muted-foreground">
          {task === "text_to_image"
            ? "Describe your subject, the setting, and the lighting. Add a style to guide the look."
            : task === "image_to_image"
              ? "Upload an image and describe what to change and what to keep. Try adding details to this room."
              : "Drag to compare the original photo with the anime illustration."}
        </p>
        {task === "text_to_image" ? <Examples /> : task === "image_to_image" ? <RoomGuide /> : <Reference />}
      </div>
    </section>
  );
});
