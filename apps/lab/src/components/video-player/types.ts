import type { ComponentProps } from "react";

export type VideoPlayerProps = {
  src: string;
  poster?: string;
  paused?: boolean;
  onEnded?: () => void;
  className?: string;
  preload?: ComponentProps<"video">["preload"];
};
