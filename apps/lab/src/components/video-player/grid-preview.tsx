"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { useMediaViewer } from "@/components/media-viewer";
import { VideoPlayer } from ".";

export function GridPreview({ src, largeSrc }: { src: string; largeSrc?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const { isOpen } = useMediaViewer();
  const [source, setSource] = useState<string>();

  useEffect(() => {
    const tile = ref.current;
    if (!tile || reduced) return;
    const mount = () => {
      const pixels = tile.clientWidth * window.devicePixelRatio;
      setSource(largeSrc && pixels > 960 ? largeSrc : src);
    };
    if (typeof IntersectionObserver === "undefined") {
      mount();
      return;
    }

    let visible = false;
    let nearby = false;
    let timer: number | undefined;
    const update = () => {
      window.clearTimeout(timer);
      if (document.hidden || (!visible && !nearby)) setSource(undefined);
      else if (visible) mount();
      // Skip speculative requests when scrolling quickly past a row.
      else timer = window.setTimeout(mount, 200);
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
    const resize = largeSrc && typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    resize?.observe(tile);
    viewport.observe(tile);
    buffer.observe(tile);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
      resize?.disconnect();
      viewport.disconnect();
      buffer.disconnect();
    };
  }, [reduced, src, largeSrc]);

  return (
    <span ref={ref} className="absolute inset-0">
      {source && !reduced && !isOpen && (
        <VideoPlayer key={source} src={source} preload="metadata" className="absolute inset-0 size-full object-cover" />
      )}
    </span>
  );
}
