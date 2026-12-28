"use client";
import Image from "next/image";
import { memo, useState } from "react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/ssr";
import { useImageGuide } from "./use-image-guide";
import { RoomGuide } from "./room-guide";

const examples = [
  ["astronaut", "An astronaut in orange faces a glowing cyan portal above still water on an alien world."],
  ["tiger", "A Bengal tiger swims through pink lotus blossoms in golden light, seen from water level."],
  ["portrait", "An alpine fashion portrait with mirrored goggles and a scarlet ski jacket."],
] as const;
const path = "/studio/guides/";

function Examples() {
  const { stage, frame, tick, select } = useImageGuide(examples.length, 2500);
  return (
    <section ref={stage}>
      <div className="pointer-events-none relative aspect-[1.75] [transform-style:preserve-3d] [perspective:130cqw] @sm:aspect-[2.1]">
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
              className="pointer-events-auto absolute left-[24%] top-[9%] h-[82%] w-[52%] cursor-pointer overflow-hidden rounded-xl border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-brand motion-safe:transition-[transform,filter] motion-safe:duration-700"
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

function Upscale() {
  const cycle = 7200;
  const { stage, reduced, frame, setPaused } = useImageGuide(cycle, "continuous");
  const [position, setPosition] = useState<number | null>(null);
  const split = position ?? (reduced ? 50 : 50 + 50 * Math.sin((frame * 2 * Math.PI) / cycle));
  return (
    <section ref={stage}>
      <div className="relative aspect-[3/2] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand overflow-hidden rounded-xl bg-background">
        <Image
          width={1536}
          height={1024}
          unoptimized
          className="absolute inset-0 size-full object-cover"
          src={path + "portrait-hd.webp"}
          alt="AI-enhanced alpine portrait"
        />
        <Image
          width={623}
          height={414}
          unoptimized
          className="absolute inset-0 size-full object-cover"
          src={path + "portrait.webp"}
          alt="Original alpine portrait"
          style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }}
        />
        <div className="pointer-events-none absolute inset-y-0" style={{ left: split + "%" }}>
          <span
            className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-brand"
            style={{ opacity: Math.min(1, split / 3, (100 - split) / 3) }}
          />
          <span className="absolute top-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-brand text-brand-foreground">
            <CaretLeftIcon weight="bold" className="size-4" />
            <CaretRightIcon weight="bold" className="size-4" />
          </span>
        </div>
        <input
          className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
          type="range"
          aria-label="Compare original and AI-enhanced example"
          step="any"
          value={split}
          onPointerDown={() => setPaused(true)}
          onChange={(e) => {
            setPaused(true);
            setPosition(Number(e.target.value));
          }}
        />
      </div>
    </section>
  );
}

export const StudioImageGuide = memo(function StudioImageGuide({
  title,
  task,
}: {
  title: string;
  task: "text_to_image" | "image_to_image" | "upscale";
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
              : "Enhance detail and enlarge your image by 4× while keeping its aspect ratio."}
        </p>
        {task === "text_to_image" ? <Examples /> : task === "image_to_image" ? <RoomGuide /> : <Upscale />}
      </div>
    </section>
  );
});
