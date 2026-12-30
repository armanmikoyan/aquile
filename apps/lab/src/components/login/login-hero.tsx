import { useEffect, useState } from "react";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react/ssr";
import { useReducedMotion } from "motion/react";
import { LogoLockup } from "@/components/brand";
import { MediaPoster } from "@/components/media-poster";
import { loginCopy } from "./constants";
import type { LoginHeroProps } from "./types";

const captions: Record<string, string> = {
  "Wolf Oath": "Frame a knight and a white wolf against a vermilion sun.",
  "Ashen Court": "Light a lion’s mane with embers beneath a golden eclipse.",
  "Moth Regent": "Frame a queen’s crown with the ivory wings of a moon moth.",
  "Ember Falcon": "Catch a falcon in flight against a sky of fire.",
};

export function LoginHero({ hero = null, thumbnails = [] }: LoginHeroProps) {
  const slides = hero ? [hero, ...thumbnails] : thumbnails;
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState<boolean | null>(null);
  const running = playing ?? !reduced;
  const count = slides.length;
  const active = slides[index] ?? slides[0];

  useEffect(() => {
    if (!running || count < 2) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => window.clearInterval(timer);
  }, [running, count]);

  return (
    <section aria-label="Aquile showcase" className="hidden lg:block self-center pt-20 pb-5">
      <div className="absolute left-6 top-4">
        <LogoLockup className="h-10 w-48" />
      </div>
      {active && (
        <>
          <div className="overflow-hidden rounded-2xl">
            <div
              className="flex h-[clamp(18rem,calc(100dvh-18rem),42rem)] transition-transform duration-700 ease-in-out motion-reduce:transition-none"
              style={{ transform: `translateX(-${slides.indexOf(active) * 100}%)` }}
            >
              {slides.map((item, i) => (
                <div key={item.id} aria-hidden={item !== active} className="relative w-full shrink-0">
                  <MediaPoster
                    item={item}
                    alt={item.title}
                    sizes="512px"
                    className="object-contain"
                    priority={i === 0}
                  />
                </div>
              ))}
            </div>
          </div>
          {count > 1 && (
            <div className="relative mt-4 flex h-18 items-center justify-center gap-4">
              {slides.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.title}
                  aria-pressed={active === item}
                  onClick={() => {
                    setIndex(i);
                    setPlaying(false);
                  }}
                  className="relative h-14 w-12 overflow-hidden rounded-lg transition-transform duration-200 aria-pressed:scale-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none"
                >
                  <MediaPoster item={item} alt="" sizes="64px" className="object-[50%_30%]" />
                </button>
              ))}
              <button
                type="button"
                aria-label={running ? "Pause slideshow" : "Play slideshow"}
                onClick={() => setPlaying(!running)}
                className="absolute right-0 grid size-10 place-items-center rounded-full bg-surface hover:bg-surface-hover"
              >
                {running ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
              </button>
            </div>
          )}
          <h1 className="page-title mt-4">{active.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{captions[active.title] ?? loginCopy.heroDescription}</p>
        </>
      )}
      <p className="mt-4 text-xs text-muted-foreground">{loginCopy.copyright}</p>
    </section>
  );
}
