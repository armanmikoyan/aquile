import type { ComponentProps } from "react";
import type { MediaItem } from "@/lib/media/types";

export type VideoWallProps = {
  columns?: MediaItem[][];
};

export type VideoWallTileProps = {
  item: MediaItem;
  live: boolean;
  preload: ComponentProps<"video">["preload"];
  priority?: boolean;
  firstPass: boolean;
};
