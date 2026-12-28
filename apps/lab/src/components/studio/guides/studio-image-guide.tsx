"use client";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import { memo, useState } from "react";
import { useImageGuide } from "./use-image-guide";
import { RoomGuide, RoomPreview } from "./room-guide";

const examples = [
  ["astronaut", "An astronaut in orange faces a glowing cyan portal above still water on an alien world."],
  ["starship", "A white starship with glowing cyan engines banks through a red sandstone canyon at sunset."],
  ["android", "A white android in the rain, its dark visor reflecting the neon lights of a futuristic city."],
] as const;
const path = "/studio/guides/";

type ImageTask = "text_to_image" | "image_to_image" | "upscale";

const exampleInterval = { first: 900, repeat: 1800 };

function cardTransform(angle: number, depth: number) {
  return `translateZ(-${depth}cqw) rotateY(${angle}deg) translateZ(${depth}cqw) rotateY(${-angle}deg)`;
}

function ExamplesPreview() {
  const { stage, frame, tick } = useImageGuide(examples.length, exampleInterval);
  return (
    <section ref={stage} className="@container size-full">
      <div className="relative size-full [transform-style:preserve-3d] [perspective:231cqw]">
        {examples.map(([src], index) => {
          const side = ((index - frame + 4) % 3) - 1;
          // Project the side cards back to the original 36% width and 3% inset.
          return (
            <span
              key={src}
              className="absolute inset-y-[6%] left-[27%] w-[46%] overflow-hidden rounded-lg motion-safe:transition-[transform,filter] motion-safe:duration-700"
              style={{
                transform: `${cardTransform((index - tick) * 120, 42.8)} rotate(${side * 6}deg)`,
                filter: side ? "brightness(.75)" : "none",
              }}
            >
              <Image fill sizes="120px" src={path + src + ".webp"} alt="" className="object-cover" />
            </span>
          );
        })}
      </div>
    </section>
  );
}

export function ImageGuidePreview({ task }: { task: ImageTask }) {
  if (task === "image_to_image") return <RoomPreview />;
  if (task === "text_to_image") return <ExamplesPreview />;
  return (
    <>
      <Image fill sizes="240px" src={path + "portrait-hd.webp"} alt="" className="object-cover" />
      <div className="absolute inset-y-0 left-0 w-1/2 overflow-hidden motion-safe:animate-upscale-preview">
        <Image
          width={623}
          height={414}
          sizes="160px"
          src={path + "portrait.webp"}
          alt=""
          className="h-full w-[100cqw] max-w-none object-cover blur-[1px]"
        />
        <span className="absolute inset-y-0 right-0 w-0.5 bg-brand drop-shadow-brand-glow" />
      </div>
    </>
  );
}

function Examples() {
  const { stage, frame, tick, select, paused, reduced, toggle } = useImageGuide(examples.length, exampleInterval);
  const Control = paused ? PlayIcon : PauseIcon;
  const label = paused ? "Resume carousel" : "Pause carousel";
  return (
    <section ref={stage}>
      {!reduced && (
        <button
          type="button"
          aria-label={label}
          title={label}
          onClick={toggle}
          className="absolute right-0 top-0 grid size-9 cursor-pointer place-items-center rounded-lg bg-surface-raised text-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-brand"
        >
          <Control aria-hidden weight="fill" className="size-4" />
        </button>
      )}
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
                transform: cardTransform(angle, 24),
                filter: side ? "brightness(.55)" : "none",
              }}
            >
              <Image
                fill
                unoptimized
                src={path + src + ".webp"}
                alt={prompt}
                className="object-cover"
                style={{ objectPosition: src === "starship" ? "center" : "center top" }}
              />
            </button>
          );
        })}
      </div>
      <p className="mx-auto min-h-[4.5em] max-w-md text-balance text-sm font-semibold text-foreground">
        “{examples[frame][1]}”
      </p>
    </section>
  );
}

function Upscale() {
  const cycle = 4800;
  const { stage, reduced, frame, setPaused } = useImageGuide(cycle, "continuous");
  const [position, setPosition] = useState<number | null>(null);
  // Leave a moment to inspect each side before reversing the reveal.
  const phase = (frame / cycle + 0.25) % 1;
  const progress = Math.min(1, Math.max(0, (Math.abs(phase * 2 - 1) - 0.06) / 0.88));
  const split = position ?? (reduced ? 50 : 12 + 76 * progress * progress * (3 - 2 * progress));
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
            className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-brand drop-shadow-brand-glow"
            style={{ opacity: Math.min(1, split / 3, (100 - split) / 3) }}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 52 24"
            className="absolute top-1/2 h-6 w-13 -translate-x-1/2 -translate-y-1/2 text-brand drop-shadow-brand-glow"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M16 4 8 12l8 8M36 4l8 8-8 8" />
          </svg>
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

export const StudioImageGuide = memo(function StudioImageGuide({ title, task }: { title: string; task: ImageTask }) {
  return (
    <section className="@container mx-auto flex w-full flex-1 flex-col justify-center rounded-lg bg-surface px-3 py-4 text-center sm:p-6">
      <div className="relative mx-auto w-full max-w-2xl">
        <header className={task === "text_to_image" ? "px-10" : undefined}>
          <h2 className="section-title">{title}</h2>
          <p className="mb-4 mt-1 text-xs leading-relaxed text-muted-foreground">
            {task === "text_to_image"
              ? "Describe your subject, the setting, and the lighting. Add a style to guide the look."
              : task === "image_to_image"
                ? "Upload an image and describe what to change and what to keep. Try adding objects to the orbital lounge."
                : "Enhance detail and enlarge your image by 4× while keeping its aspect ratio."}
          </p>
        </header>
        {task === "text_to_image" ? <Examples /> : task === "image_to_image" ? <RoomGuide /> : <Upscale />}
      </div>
    </section>
  );
});
