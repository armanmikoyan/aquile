import { useEffect, useState } from "react";
import { assetSource } from "@/lib/media/utils";
import type { MediaItem } from "@/lib/media/types";
import { aspectLabel } from "@/lib/site/utils";

/** Older uploads may lack duration metadata. Read only the selected clip's header before quoting. */
export function useEditSource(
  id: string | undefined,
  assets: MediaItem[],
  favorites: MediaItem[],
  presets: MediaItem[],
) {
  const source = id
    ? (assets.find((item) => item.id === id) ??
      favorites.find((item) => item.id === id) ??
      presets.find((item) => item.id === id))
    : undefined;
  const url = id && !source?.durationMs ? (source?.src ?? assetSource(id)) : undefined;
  const [metadata, setMetadata] = useState<{ url: string; seconds: number }>();
  useEffect(() => {
    if (!url) return;
    const video = document.createElement("video");
    video.preload = "metadata";
    const controller = new AbortController();
    const options = { signal: controller.signal };
    video.addEventListener(
      "loadedmetadata",
      () => setMetadata({ url, seconds: Number.isFinite(video.duration) ? Math.round(video.duration) : 0 }),
      options,
    );
    video.addEventListener("error", () => setMetadata({ url, seconds: 0 }), options);
    video.src = url;
    return () => {
      controller.abort();
      video.removeAttribute("src");
    };
  }, [url]);
  const seconds = source?.durationMs
    ? Math.round(source.durationMs / 1000)
    : metadata && metadata.url === url
      ? metadata.seconds
      : undefined;
  return { seconds, pending: !!url && seconds === undefined, aspect: source && aspectLabel(source.aspect) };
}
