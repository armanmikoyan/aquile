import { useImageGuide } from "@/components/studio/guides/use-image-guide";
import { MediaPoster } from "@/components/media-poster";
import type { LoginHeroProps } from "./types";

export function LoginHero({ hero = null, thumbnails = [] }: LoginHeroProps) {
  const slides = hero ? [hero, ...thumbnails] : thumbnails;
  const count = slides.length;
  const { stage, frame, tick, select } = useImageGuide(count || 1, 6500, count > 1);
  if (!count) return null;
  return (
    <section
      ref={stage}
      aria-label="Aquile showcase"
      className="relative h-45 w-full max-w-[416px] md:aspect-[2/3] md:h-auto md:max-w-[clamp(20rem,44svh,28rem)]"
    >
      {slides.map((item, i) => (
        <div key={item.id} aria-hidden={i !== frame} className="absolute inset-0 aria-hidden:opacity-0">
          <MediaPoster
            item={item}
            alt={item.title}
            sizes="(max-width: 767px) min(92vw, 416px), 448px"
            className="object-cover object-[50%_30%]"
            priority={i === 0}
            immediate
            skeleton={false}
          />
        </div>
      ))}

      {count > 1 && (
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-2.5 rounded-xl bg-black/75 px-3 py-2 backdrop-blur-md md:bottom-5">
          {slides.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={item.title}
              aria-pressed={frame === i}
              onClick={() => select(tick + i - frame)}
              className="relative h-10 w-8 cursor-pointer overflow-hidden rounded-md opacity-60 transition duration-300 hover:opacity-100 aria-pressed:scale-110 aria-pressed:opacity-100 motion-reduce:transition-none md:h-14 md:w-11"
            >
              <MediaPoster item={item} alt="" sizes="44px" className="object-[50%_30%]" immediate />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
