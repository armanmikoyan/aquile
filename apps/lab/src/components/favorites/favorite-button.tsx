"use client";

import { HeartIcon as Heart } from "@phosphor-icons/react/ssr";
import { motion, useAnimationControls, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { useLoginHref, useSessionUser } from "@/components/auth/hooks";
import { cn } from "cn";
import { setFavorite } from "./actions";
import { FAVORITES_COPY } from "./constants";
import { fireLikeBurst } from "./like-burst";
import { useSetFavoriteOverride } from "./optimistic";
import type { FavoriteButtonProps } from "./types";

const POP = { duration: 0.32, ease: [0.22, 1, 0.36, 1] } as const;

export function FavoriteButton({ assetId, item, favorite, overlay = false, className, onChange }: FavoriteButtonProps) {
  const router = useRouter();
  const loginHref = useLoginHref();
  const { user, loading } = useSessionUser();
  const reduceMotion = useReducedMotion();
  const controls = useAnimationControls();
  const setOverride = useSetFavoriteOverride();
  const desiredRef = useRef(favorite);
  const confirmedRef = useRef(favorite);
  const inFlightRef = useRef(false);
  const liked = Boolean(favorite);

  // One request at a time: if the heart is tapped again mid-save, the next
  // request sends only the newest desired state, so the last tap always wins.
  const flush = async () => {
    if (inFlightRef.current) return;

    inFlightRef.current = true;

    try {
      while (true) {
        const target = desiredRef.current;
        const result = await setFavorite(assetId, target).catch(() => ({ ok: false }));

        if (!result.ok) {
          if (desiredRef.current !== target) continue;

          desiredRef.current = confirmedRef.current;
          setOverride(assetId, { liked: confirmedRef.current, item });
          onChange(confirmedRef.current);
          return;
        }

        confirmedRef.current = target;

        if (desiredRef.current === target) return;
      }
    } finally {
      inFlightRef.current = false;
    }
  };

  return (
    <motion.button
      type="button"
      aria-label={liked ? FAVORITES_COPY.unlike : FAVORITES_COPY.like}
      aria-pressed={liked}
      whileTap={reduceMotion ? undefined : { scale: 0.86 }}
      transition={{ type: "spring", stiffness: 520, damping: 30 }}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();

        if (loading) return;

        if (!user) {
          router.push(loginHref);
          return;
        }

        if (!inFlightRef.current) confirmedRef.current = liked;
        const next = inFlightRef.current ? !desiredRef.current : !liked;
        desiredRef.current = next;
        setOverride(assetId, { liked: next, item });
        onChange(next);

        if (next) {
          fireLikeBurst(event.currentTarget.getBoundingClientRect());

          if (!reduceMotion) void controls.start({ scale: [1, 1.18, 1] }, POP);
        }

        void flush();
      }}
      className={cn(
        "relative grid size-8 place-items-center overflow-visible rounded-full border border-transparent text-foreground/80 transition-colors hover:text-foreground pointer-coarse:size-11 pointer-coarse:-m-1.5",
        overlay && "text-media-foreground",
        liked && "text-heart hover:text-heart/80",
        className,
      )}
    >
      <motion.span
        className={cn(
          "relative grid place-items-center",
          overlay && "size-8 rounded-full bg-media-scrim/55 transition-colors hover:bg-media-scrim/75",
        )}
        initial={false}
        animate={controls}
      >
        <Heart weight={liked ? "fill" : "bold"} className="size-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]" />
      </motion.span>
    </motion.button>
  );
}
