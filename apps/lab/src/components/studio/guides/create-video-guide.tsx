"use client";

import { PauseIcon, PlayIcon } from "@phosphor-icons/react/ssr";
import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { useVideoPlayer } from "@/components/video-player/hooks";
import { cardTransform } from "./card-transform";
import { TASK_GUIDES } from "./guide-constants";

const shots = [
  ["strike", "Track two sorcerers trading blows on a misty bridge, their fists trailing violet and gold sparks."],
  ["dodge", "Circle the hooded fighter as he ducks a glowing punch and spins into a counterattack."],
  ["standoff", "Pull back as the rivals slide apart, revealing a city floating beyond the bridge."],
] as const;

function Shot({ src, paused, onEnd }: { src: string; paused: boolean; onEnd: () => void }) {
  // Keep the opening frame visible until the card reaches the center.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 700);
    return () => clearTimeout(timer);
  }, []);
  const { videoRef, ready, failed, setFailed } = useVideoPlayer(paused || !settled);
  if (failed) return null;

  return (
    <video
      ref={videoRef}
      aria-hidden
      className={ready ? "absolute inset-0 size-full" : "absolute inset-0 size-full opacity-0"}
      src={src}
      muted
      playsInline
      preload="none"
      disablePictureInPicture
      onEnded={onEnd}
      onError={() => setFailed(true)}
    />
  );
}

export function CreateVideoGuide({ title }: { title: string }) {
  const [tick, setTick] = useState(0);
  const [paused, setPaused] = useState<boolean>();
  const reduced = useReducedMotion();
  const stopped = paused ?? !!reduced;
  const Control = stopped ? PlayIcon : PauseIcon;
  const label = stopped ? "Play carousel" : "Pause carousel";
  const frame = ((tick % shots.length) + shots.length) % shots.length;

  return (
    <section className="mx-auto flex w-full flex-1 flex-col justify-center overflow-clip rounded-lg bg-surface px-3 py-4 text-center sm:p-6">
      <div className="@container relative mx-auto w-full max-w-2xl">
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
        <div className="pointer-events-none my-5 grid justify-items-center [transform-style:preserve-3d] [perspective:185cqw]">
          {shots.map(([id], index) => {
            const side = ((index - frame + 4) % 3) - 1;
            const path = "/studio/guides/bridge-" + id;
            return (
              <button
                key={id}
                type="button"
                aria-label={"Video example " + (index + 1)}
                aria-pressed={side === 0}
                onClick={() => setTick(tick + (side || 1))}
                className="pointer-events-auto relative col-start-1 row-start-1 aspect-video w-[57%] cursor-pointer overflow-hidden rounded-xl bg-cover bg-center focus-visible:outline-2 focus-visible:outline-brand motion-safe:transition-[transform,filter] motion-safe:duration-700"
                style={{
                  backgroundImage: `url(${path}.webp)`,
                  transform: cardTransform((index - tick) * 120, 46),
                  filter: side ? "brightness(.65)" : "none",
                }}
              >
                {side === 0 && <Shot src={path + ".mp4"} paused={stopped} onEnd={() => setTick(tick + 1)} />}
              </button>
            );
          })}
        </div>
        <p className="mx-auto min-h-[4.5em] max-w-md text-balance text-sm font-semibold text-foreground">
          “{shots[frame][1]}”
        </p>
      </div>
    </section>
  );
}
