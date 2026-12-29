"use client";

import { PauseIcon, PlayIcon } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { useVideoPlayer } from "@/components/video-player/hooks";
import { cardTransform } from "./card-transform";
import { TASK_GUIDES } from "./guide-constants";

const shots = ["strike", "dodge", "standoff"];
const steps = [
  ["Characters", "Add a reference image for each fighter to guide their appearance."],
  [
    "Gloves",
    "Add the gloves as a reference. Give the fighter in blue the violet pair and the hooded fighter the gold pair.",
  ],
  ["Result", "“Track the fighters as they trade punches on a misty bridge, then pull back as they slide apart.”"],
] as const;

function Shot({ src, paused, onEnd }: { src: string; paused: boolean; onEnd: () => void }) {
  // Keep the opening frame visible until the card reaches the center.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 700);
    return () => clearTimeout(timer);
  }, []);
  const present = useIsPresent();
  const reduced = useReducedMotion();
  const [ended, setEnded] = useState(false);
  const { videoRef, ready, failed, setFailed } = useVideoPlayer(paused || !settled || !present || ended);

  // Let the action settle, then carry the final frame out with the card.
  useEffect(() => {
    if ((!ended && !failed) || paused || !present) return;
    const timer = setTimeout(onEnd, 450);
    return () => clearTimeout(timer);
  }, [ended, failed, paused, present, onEnd]);
  if (failed) return null;

  return (
    <motion.video
      exit={{ opacity: 0, transition: reduced ? { duration: 0 } : { delay: 0.35, duration: 0.35 } }}
      ref={videoRef}
      aria-hidden
      className={ready ? "absolute inset-0 size-full" : "absolute inset-0 size-full opacity-0"}
      src={src}
      muted
      playsInline
      preload="none"
      disablePictureInPicture
      onEnded={() => setEnded(true)}
      onError={() => setFailed(true)}
    />
  );
}

export function CreateVideoGuide({ title }: { title: string }) {
  const [tick, setTick] = useState(0);
  const [clip, setClip] = useState(0);
  const advance = useCallback(() => {
    setClip(0);
    setTick((value) => value + 1);
  }, []);
  const nextClip = useCallback(() => {
    if (clip === shots.length - 1) advance();
    else setClip(clip + 1);
  }, [clip, advance]);
  const [paused, setPaused] = useState<boolean>();
  const reduced = useReducedMotion();
  const stopped = paused ?? !!reduced;
  const Control = stopped ? PlayIcon : PauseIcon;
  const label = stopped ? "Play carousel" : "Pause carousel";
  const frame = ((tick % steps.length) + steps.length) % steps.length;
  useEffect(() => {
    if (stopped || frame === 2) return;
    const timer = setTimeout(advance, 4000);
    return () => clearTimeout(timer);
  }, [advance, frame, stopped]);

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
          {steps.map(([id], index) => {
            const side = ((index - frame + 4) % 3) - 1;
            const path = "/studio/guides/bridge-" + shots[clip];
            return (
              <button
                key={id}
                type="button"
                aria-label={id}
                aria-pressed={side === 0}
                onClick={() => {
                  setClip(0);
                  setTick(tick + (side || 1));
                }}
                className="pointer-events-auto relative col-start-1 row-start-1 aspect-video w-[57%] cursor-pointer overflow-hidden rounded-xl bg-cover bg-center focus-visible:outline-2 focus-visible:outline-brand motion-safe:transition-[transform,filter] motion-safe:duration-700"
                style={{
                  backgroundImage: index === 2 ? `url(${path}.webp)` : undefined,
                  // A shallow arc keeps the outer edges inside the guide throughout the slide.
                  transform: `translateX(${side * 32}cqw) ${cardTransform((index - tick) * 120, 8)} scale(${side ? 0.48 : 1})`,
                  filter: side ? "brightness(.65)" : "none",
                }}
              >
                {index === 0 && (
                  <span className="absolute inset-0 grid grid-cols-2 gap-1">
                    {["violet", "gold"].map((name) => (
                      <span key={name} className="relative overflow-hidden rounded-lg">
                        <Image
                          fill
                          sizes="192px"
                          className="object-cover"
                          src={`/studio/guides/bridge-${name}.webp`}
                          alt=""
                        />
                      </span>
                    ))}
                  </span>
                )}
                {index === 1 && (
                  <Image
                    fill
                    sizes="384px"
                    className="object-cover object-[center_58%]"
                    src="/studio/guides/bridge-gloves.webp"
                    alt=""
                  />
                )}
                <AnimatePresence>
                  {index === 2 && side === 0 && (
                    <Shot key={path} src={path + ".mp4"} paused={stopped} onEnd={nextClip} />
                  )}
                </AnimatePresence>
              </button>
            );
          })}
        </div>
        <p className="mx-auto min-h-[4.5em] max-w-md text-balance text-sm font-semibold text-foreground">
          <span className="mb-1 block text-xs font-medium text-muted-foreground">{steps[frame][0]}</span>
          {steps[frame][1]}
        </p>
      </div>
    </section>
  );
}
