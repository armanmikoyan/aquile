import type { ComponentProps } from "react";

export type VideoPlayerProps = {
  src: string;
  poster?: string;
  className?: string;
  preload?: ComponentProps<"video">["preload"];
};
