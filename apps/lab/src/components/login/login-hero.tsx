import { FilmSlateIcon as Clapperboard, ImageIcon } from "@phosphor-icons/react/ssr";
import { LogoLockup } from "@/components/brand";
import { MediaPoster } from "@/components/media-poster";
import { VideoPlayer } from "@/components/video-player";
import { loginCopy } from "./constants";
import type { LoginHeroProps } from "./types";

export function LoginHero({ hero = null, thumbnails = [] }: LoginHeroProps) {
  return (
    <section className="relative hidden h-[clamp(36rem,90dvh,48rem)] self-center overflow-hidden rounded-2xl lg:block">
      {hero ? (
        <>
          <MediaPoster item={hero} sizes="512px" priority />
          {hero.kind === "video" ? (
            <VideoPlayer src={hero.src} preload="auto" className="absolute inset-0 size-full object-cover" />
          ) : null}
        </>
      ) : null}
      <div className="absolute inset-0 bg-linear-to-r from-black/80 via-black/25 to-transparent" />

      <div className="relative flex h-full flex-col justify-between p-6">
        <LogoLockup className="w-96" />

        <div className="mt-auto mb-8 max-w-125">
          <h1 className="page-title">
            {loginCopy.heroTitleBefore}
            <br />
            <span className="font-normal">{loginCopy.heroTitleAccent}</span>
          </h1>
          <p className="mt-1.5 max-w-90 text-sm leading-relaxed text-muted-foreground">{loginCopy.heroDescription}</p>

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
                <div className="absolute inset-0 bg-linear-to-t from-black/90 via-transparent to-transparent" />
                <span className="absolute inset-x-1.5 bottom-1.5 text-xs text-white">{item.title}</span>
              </div>
            ))}
            <div className="ml-1 flex flex-col gap-2 pb-1">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clapperboard weight="bold" className="size-3 text-muted-foreground" />
                {loginCopy.motion}
              </span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ImageIcon weight="bold" className="size-3 text-muted-foreground" />
                {loginCopy.image}
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">{loginCopy.copyright}</p>
      </div>
    </section>
  );
}
