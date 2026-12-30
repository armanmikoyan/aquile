"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

export function useVideoPlayer(paused?: boolean) {
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  // Wait for the observer before playing. Starting `true` made every tile on
  // the wall begin streaming on mount, including the offscreen loop copies.
  const [inView, setInView] = useState(() => typeof IntersectionObserver === "undefined");
  const reduceMotion = useReducedMotion();
  const stopped = paused ?? !!reduceMotion;
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Reveal the clip once it has a frame. Never seek: the wall repeats a few
    // clips across many tiles, and a seek makes each element fetch its own
    // byte ranges instead of sharing one download.
    const start = () => setReady(true);

    if (video.readyState >= 2) start();
    video.addEventListener("loadeddata", start);
    video.addEventListener("canplay", start);

    return () => {
      video.removeEventListener("loadeddata", start);
      video.removeEventListener("canplay", start);
      // A detached media element can continue buffering after a grid tile unmounts.
      if (!video.isConnected && video.networkState !== video.NETWORK_EMPTY) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof IntersectionObserver === "undefined") return;

    // Strict visibility: a clip that is off screen must not keep a stream open
    // for the six-connection budget other requests need.
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: "0px",
    });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const sync = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    const style = getComputedStyle(video);
    const hidden = style.display === "none" || style.visibility === "hidden";
    const allowed = !stopped && document.visibilityState !== "hidden" && inView && !hidden;

    if (!allowed) {
      video.pause();
      return;
    }

    // `preload="none"` means nothing has loaded yet: play() is what starts the
    // fetch, and `loadeddata` then reveals the clip over its poster.
    if (video.paused) void video.play()?.catch(() => {});
  }, [inView, stopped]);

  useEffect(() => {
    sync();
  }, [sync]);

  // Tabs and route commits can hide a player without the observer firing.
  useEffect(() => {
    const onSync = () => sync();

    document.addEventListener("visibilitychange", onSync);
    window.addEventListener("aquile:media-resync", onSync);

    return () => {
      document.removeEventListener("visibilitychange", onSync);
      window.removeEventListener("aquile:media-resync", onSync);
    };
  }, [sync]);

  return { videoRef, failed, setFailed, ready };
}
