import { WaveformIcon as AudioLines, FilmStripIcon as Film, ImageIcon } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import type { MediaKind } from "@/lib/media/types";

type MediaKindBadgeProps = {
  kind: MediaKind;
  className?: string;
};

const KIND_LABEL: Record<MediaKind, string> = {
  video: "Video",
  image: "Image",
  audio: "Audio",
};

export function MediaKindBadge({ kind, className }: MediaKindBadgeProps) {
  const icon =
    kind === "video" ? (
      <Film weight="light" className="size-5" />
    ) : kind === "audio" ? (
      <AudioLines weight="light" className="size-5" />
    ) : (
      <ImageIcon weight="light" className="size-5" />
    );

  return (
    <span
      role="img"
      aria-label={KIND_LABEL[kind]}
      className={cn("pointer-events-none grid size-8 place-items-center", className)}
    >
      <span className="grid size-7 place-items-center rounded-full bg-background/40 text-foreground/90 shadow-[0_1px_4px_rgba(0,0,0,0.35)] backdrop-blur-md">
        {icon}
      </span>
    </span>
  );
}
