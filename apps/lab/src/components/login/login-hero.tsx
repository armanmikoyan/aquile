import { FilmSlateIcon as Clapperboard, ArrowsOutIcon as Maximize } from "@phosphor-icons/react/ssr";
import { LogoLockup } from "@/components/brand";
import { MediaPoster } from "@/components/media-poster";
import { VideoPlayer } from "@/components/video-player";
import { loginCopy } from "./constants";
import type { LoginHeroProps } from "./types";

export function LoginHero({ hero = null, thumbnails = [] }: LoginHeroProps) {
  return (
    <section className="relative hidden min-h-screen overflow-hidden lg:block">
      {hero ? (
        <>
          <MediaPoster item={hero} sizes="50vw" priority />
          {hero.kind === "video" ? (
            <VideoPlayer src={hero.src} preload="auto" className="absolute inset-0 size-full object-cover" />
          ) : null}
        </>
      ) : null}
      <div className="absolute inset-0 bg-background/60" />

      <div className="relative flex min-h-screen flex-col justify-between p-8 xl:p-10">
        <LogoLockup className="w-96" />

        <div className="max-w-125">
          <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] font-medium leading-[0.98] tracking-[-0.06em] text-foreground">
            {loginCopy.heroTitleBefore}
            <br />
            <span className="font-normal">{loginCopy.heroTitleAccent}</span>
          </h1>
          <p className="mt-4 max-w-90 text-sm leading-relaxed text-foreground/55">{loginCopy.heroDescription}</p>

          <div className="mt-7 flex items-end gap-2">
            {thumbnails.map((item, index) => (
              <div
                key={item.id}
                className="relative overflow-hidden rounded-lg border border-transparent"
                style={{
                  width: index === 1 ? "6.5rem" : "5.125rem",
                  height: index === 1 ? "8rem" : "6.5rem",
                }}
              >
                <MediaPoster item={item} alt={item.title} sizes="120px" />
                <div className="absolute inset-0 bg-background/50" />
                <span className="absolute bottom-1.5 left-1.5 text-xs text-foreground/70">{item.title}</span>
              </div>
            ))}
            <div className="ml-1 flex flex-col gap-2 pb-1">
              <span className="flex items-center gap-1.5 text-xs text-foreground/70">
                <Clapperboard weight="bold" className="size-3 text-foreground/70" />
                {loginCopy.motion}
              </span>
              <span className="flex items-center gap-1.5 text-xs text-foreground/70">
                <Maximize weight="bold" className="size-3 text-foreground/70" />
                {loginCopy.upscale}
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-foreground/60">{loginCopy.copyright}</p>
      </div>
    </section>
  );
}
