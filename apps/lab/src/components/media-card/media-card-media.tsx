import { useCallback, useState } from "react";
import { useReducedMotion } from "motion/react";
import { MediaPoster } from "@/components/media-poster";
import { VideoPlayer } from "@/components/video-player";
import type { MediaCardMediaProps } from "./types";

export function MediaCardMedia({ item, priority, skeleton, onError }: MediaCardMediaProps) {
  return (
    <>
      <MediaPoster item={item} priority={priority} skeleton={skeleton} onError={onError} />
      {item.kind === "video" ? <GridPreview src={item.previewSrc ?? item.src} /> : null}
    </>
  );
}

function GridPreview({ src }: { src: string }) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  const observe = useCallback(
    (tile: HTMLSpanElement | null) => {
      if (!tile || reduced) return;
      if (typeof IntersectionObserver === "undefined") {
        setMounted(true);
        return;
      }

      let visible = false;
      let nearby = false;
      let timer: number | undefined;
      const update = () => {
        window.clearTimeout(timer);
        if (document.hidden || (!visible && !nearby)) setMounted(false);
        else if (visible) setMounted(true);
        // Skip speculative requests when scrolling quickly past a row.
        else timer = window.setTimeout(() => setMounted(true), 200);
      };
      const viewport = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      });
      const buffer = new IntersectionObserver(
        ([entry]) => {
          nearby = entry.isIntersecting;
          update();
        },
        { rootMargin: "120px 0px 320px" },
      );
      viewport.observe(tile);
      buffer.observe(tile);
      document.addEventListener("visibilitychange", update);
      return () => {
        window.clearTimeout(timer);
        document.removeEventListener("visibilitychange", update);
        viewport.disconnect();
        buffer.disconnect();
      };
    },
    [reduced],
  );

  return (
    <span ref={observe} className="absolute inset-0">
      {mounted && !reduced && (
        <VideoPlayer key={src} src={src} preload="metadata" className="absolute inset-0 size-full object-cover" />
      )}
    </span>
  );
}
