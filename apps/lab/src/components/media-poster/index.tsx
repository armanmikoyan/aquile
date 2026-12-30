"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "cn";
import { MediaSkeleton } from "@/components/media-skeleton";
import { useMarkMediaLoaded, useMediaLoaded } from "@/components/media-cache";
import { POSTER_FIRST_FRAME, TILE_SIZES } from "./constants";
import type { MediaPosterProps } from "./types";

/**
 * Keep private originals direct. Public gallery stills can use responsive
 * thumbnails, with a retry against storage if the optimizer times out.
 */
function isDirectOriginal(src: string | undefined): boolean {
  return src !== undefined && (src.startsWith("/api/media/") || /\.png(?:[?#]|$)/i.test(src));
}

/** The poster image; a video without one shows its own first frame. */
export function MediaPoster({
  item,
  alt,
  sizes = TILE_SIZES,
  priority = false,
  fetchPriority,
  immediate = false,
  className,
  onLoad,
  onError,
  skeleton = true,
}: MediaPosterProps) {
  const key = item?.poster ?? item?.src ?? item?.kind ?? "";
  const assetId = item?.assetId ?? item?.id;
  const remembered = useMediaLoaded(assetId);
  const markMediaLoaded = useMarkMediaLoaded();
  const imageRef = useRef<HTMLImageElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onLoadRef = useRef(onLoad);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [fallbackKey, setFallbackKey] = useState<string | null>(null);
  const usingFallback = fallbackKey === key && item?.fallbackSrc !== undefined;
  const imageSrc = usingFallback ? item?.fallbackSrc : item?.poster;
  const videoSrc = usingFallback ? item?.fallbackSrc : item?.src;
  const loaded = remembered || loadedKey === key;
  const failed = failedKey === key;
  const showcase = imageSrc?.includes("/site/images/collection/");
  const publicStill = item?.kind === "image" && !item.fallbackSrc && imageSrc?.includes("/site/images/");
  const [directKey, setDirectKey] = useState<string | null>(null);
  const markLoaded = useCallback(() => {
    setLoadedKey(key);
    markMediaLoaded(assetId);
  }, [key, assetId, markMediaLoaded]);
  const markFailed = useCallback(() => {
    if (item?.fallbackSrc && fallbackKey !== key) {
      setFallbackKey(key);
      return;
    }

    setFailedKey(key);
    onError?.();
  }, [key, item?.fallbackSrc, fallbackKey, onError]);

  useEffect(() => {
    onLoadRef.current = onLoad;
  }, [onLoad]);

  useEffect(() => {
    if (loaded) onLoadRef.current?.();
  }, [loaded]);

  useEffect(() => {
    const image = imageRef.current;
    const video = videoRef.current;

    if (image?.complete && image.naturalWidth > 0) markLoaded();
    if (!video) return;
    if (video.readyState >= 2) {
      markLoaded();
      return;
    }
    if (priority) return;
    if (typeof IntersectionObserver === "undefined") {
      video.preload = "metadata";
      return;
    }
    const observer = new IntersectionObserver(
      (entries, activeObserver) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        activeObserver.disconnect();
        video.preload = "metadata";
      },
      { rootMargin: "200px" },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [markLoaded, priority, videoSrc]);

  // Keep the keyed pulse mounted as metadata resolves into an image or video.
  const placeholder = !loaded && !failed && skeleton ? <MediaSkeleton key="placeholder" /> : null;
  if (!item) return placeholder;
  if (item.poster) {
    return (
      <>
        {immediate && placeholder}
        <span
          className={cn(
            "absolute inset-0 transition-opacity duration-180 motion-reduce:transition-none",
            immediate || loaded ? "opacity-100" : "opacity-0",
          )}
        >
          <Image
            ref={imageRef}
            src={imageSrc!}
            alt={alt ?? (item.kind === "video" ? "" : item.title)}
            {...(item.posterSize ?? { fill: true })}
            priority={priority}
            fetchPriority={fetchPriority}
            sizes={showcase && sizes === TILE_SIZES ? "(min-width: 1024px) 30vw, (min-width: 640px) 70vw, 50vw" : sizes}
            quality={showcase || item.kind === "video" ? 90 : undefined}
            unoptimized={publicStill ? directKey === key : item.fallbackSrc !== undefined || isDirectOriginal(imageSrc)}
            onLoad={markLoaded}
            onError={() => {
              if (publicStill && directKey !== key) setDirectKey(key);
              else markFailed();
            }}
            className={cn("size-full object-cover", className)}
          />
        </span>
        {!immediate && placeholder}
        {failed ? <span aria-hidden="true" className="absolute inset-0 bg-surface-raised" /> : null}
      </>
    );
  }

  if (item.kind === "video" && item.src) {
    return (
      <>
        <span
          className={cn(
            "absolute inset-0 transition-opacity duration-180 motion-reduce:transition-none",
            loaded ? "opacity-100" : "opacity-0",
          )}
        >
          <video
            key={videoSrc}
            ref={videoRef}
            aria-hidden
            src={`${videoSrc}${POSTER_FIRST_FRAME}`}
            muted
            playsInline
            preload={priority ? "metadata" : "none"}
            onLoadedData={markLoaded}
            onError={markFailed}
            className={cn("absolute inset-0 size-full object-cover", className)}
          />
        </span>
        {placeholder}
        {failed ? <span aria-hidden="true" className="absolute inset-0 bg-surface-raised" /> : null}
      </>
    );
  }

  return null;
}
