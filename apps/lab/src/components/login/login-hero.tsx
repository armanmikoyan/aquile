import { cardTransform } from "@/components/studio/guides/card-transform";
import { useImageGuide } from "@/components/studio/guides/use-image-guide";
import { LogoLockup } from "@/components/brand";
import { MediaPoster } from "@/components/media-poster";
import { loginCopy } from "./constants";
import type { LoginHeroProps } from "./types";

export function LoginHero({ hero = null, thumbnails = [] }: LoginHeroProps) {
  const slides = hero ? [hero, ...thumbnails] : thumbnails;
  const count = slides.length;
  const { stage, frame, tick, select } = useImageGuide(count || 1, 4000, count > 1);
  const active = slides[frame];

  return (
    <section ref={stage} aria-label="Aquile showcase" className="hidden lg:block self-center pt-16 pb-6 text-center">
      <div className="absolute left-6 top-4">
        <LogoLockup className="h-10 w-48" />
      </div>
      {active && (
        <>
          <div className="relative mx-auto aspect-[2/3] h-[clamp(21rem,calc(100dvh-15rem),44rem)] overflow-hidden">
            {slides.map((item, i) => (
              <div key={item.id} aria-hidden={i !== frame} className="absolute inset-0 aria-hidden:opacity-0">
                <MediaPoster
                  item={item}
                  alt={item.title}
                  sizes="470px"
                  className="object-cover object-[50%_30%]"
                  priority={i === 0}
                  immediate
                  skeleton={false}
                />
              </div>
            ))}
          </div>
          {count > 1 && (
            <div className="@container mx-auto mt-4 w-52">
              <div className="relative h-24 [transform-style:preserve-3d] [perspective:130cqw]">
                {slides.map((item, i) => {
                  const offset = (i - frame + count) % count;
                  const side = offset === count - 1 && count > 2 ? -1 : offset;
                  const hidden = side > 1;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={item.title}
                      aria-pressed={active === item}
                      aria-hidden={hidden}
                      tabIndex={hidden ? -1 : 0}
                      onClick={() => select(tick + (side || 1))}
                      className="absolute left-[28%] top-[9%] h-[82%] w-[44%] cursor-pointer overflow-hidden rounded-lg focus-visible:outline-brand motion-safe:transition-[transform,filter] motion-safe:duration-700"
                      style={{
                        transform: `${cardTransform(((i - tick) * 360) / count, 28)} rotate(${hidden ? 0 : side * 6}deg)`,
                        filter: side ? "brightness(.55)" : "none",
                        pointerEvents: hidden ? "none" : "auto",
                      }}
                    >
                      <MediaPoster item={item} alt="" sizes="92px" className="object-[50%_30%]" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
      <p className="mt-4 text-xs text-muted-foreground">{loginCopy.copyright}</p>
    </section>
  );
}
