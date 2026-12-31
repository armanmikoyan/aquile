import Image from "next/image";
import type { ReactNode } from "react";
import { EmptyState } from "@/ui/empty-state";

type Props = {
  artwork: "assets" | "favorites" | "image" | "video" | "explore";
  title: string;
  description: string;
  action: ReactNode;
  className?: string;
};

// Each stack uses one horizontal strip of three photos.
function PhotoStack({ src }: { src: string }) {
  const photo =
    "absolute h-[72%] w-[31%] rounded-xl bg-size-[300%_100%] shadow-floating motion-safe:transition-[translate,filter] duration-300 ease-out";
  const style = { backgroundImage: `url(${src})` };
  return (
    <div
      aria-hidden
      className="group/stack relative flex aspect-[280/148] w-[88%] mx-auto max-w-[420px] justify-center"
    >
      <span
        style={style}
        className={`${photo} top-[16%] -translate-x-[59%] -rotate-[16deg] bg-left brightness-75 motion-safe:group-hover/stack:-translate-x-[116%] motion-safe:group-hover/stack:brightness-100`}
      />
      <span
        style={style}
        className={`${photo} top-[16%] translate-x-[59%] rotate-[16deg] bg-right brightness-75 motion-safe:group-hover/stack:translate-x-[116%] motion-safe:group-hover/stack:brightness-100`}
      />
      <span style={style} className={`${photo} top-[7%] bg-center motion-safe:group-hover/stack:-translate-y-1`} />
    </div>
  );
}

export function MediaArtwork({ artwork }: Pick<Props, "artwork">) {
  const src = `/images/empty/${artwork}.webp`;
  return artwork === "assets" || artwork === "favorites" || artwork === "image" ? (
    <PhotoStack src={src} />
  ) : (
    <Image
      src={src}
      width={artwork === "explore" ? 672 : 420}
      height={artwork === "explore" ? 224 : 222}
      className="h-auto max-w-full rounded-2xl motion-safe:transition-transform duration-300 ease-out motion-safe:hover:scale-105 motion-safe:hover:-translate-y-1"
      alt=""
      unoptimized
    />
  );
}

export function MediaEmptyState({ artwork, className, ...props }: Props) {
  return (
    <EmptyState
      {...props}
      className={`flex-1 rounded-2xl [&>h2]:sm:text-login-title [&>p]:max-w-sm [&>p]:sm:text-base ${className ?? ""}`}
      illustration={<MediaArtwork artwork={artwork} />}
    />
  );
}
