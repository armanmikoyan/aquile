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
    <section aria-label="Aquile showcase" className="hidden lg:block self-center py-16 text-center">
      <div className="absolute left-6 top-4">
        <LogoLockup className="h-10 w-48" />
      </div>
      {active && (
        <>
          <div className="relative grid h-[clamp(18rem,calc(100dvh-21rem),28rem)] place-items-center">
            {slides.map((item, i) => {
              const offset = (i - index + count) % count;
              const side = offset === count - 1 && count > 2 ? -1 : offset;
              const hidden = side > 1;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Show ${item.title}`}
                  aria-hidden={hidden}
                  tabIndex={hidden ? -1 : 0}
                  onClick={() => {
                    setIndex(i);
                    setPlaying(false);
                  }}
                  className="absolute h-[90%] aspect-[2/3] overflow-hidden rounded-2xl shadow-xl shadow-black/50 focus-visible:outline-brand motion-safe:transition-[transform,filter,opacity] motion-safe:duration-700"
                  style={{
                    transform: `translateX(${hidden ? 0 : side * 39}%) rotate(${hidden ? 0 : side * 6}deg)`,
                    filter: side ? "brightness(.55)" : "none",
                    zIndex: hidden ? 0 : side ? 1 : 2,
                    opacity: hidden ? 0 : 1,
                    pointerEvents: hidden ? "none" : "auto",
                  }}
                >
                  <MediaPoster
                    item={item}
                    alt={item.title}
                    sizes="270px"
                    className="object-[50%_30%]"
                    priority={i === 0}
                  />
                </button>
              );
            })}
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
                  className="relative h-14 w-12 overflow-hidden rounded-lg transition-opacity duration-200 opacity-65 aria-pressed:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none"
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
