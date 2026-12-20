"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { MediaItem } from "@/lib/media/types";
import { ReferenceHoverVideo } from "./hover-video";

export const REFERENCE_MENTION_CLASS =
  "pointer-events-auto -mx-px cursor-default rounded-sm bg-brand/10 px-px py-0.5 text-brand-secondary";

export type HoveredReference = {
  reference: { asset: MediaItem };
  rect: DOMRect;
};

export function useReferenceHover() {
  const [hovered, setHovered] = useState<HoveredReference | null>(null);

  useEffect(() => {
    function clear() {
      setHovered(null);
    }

    window.addEventListener("nav-menu-open", clear);

    return () => window.removeEventListener("nav-menu-open", clear);
  }, []);

  useEffect(() => {
    if (!hovered) return;

    function clear() {
      setHovered(null);
    }

    window.addEventListener("resize", clear);
    window.addEventListener("scroll", clear, true);

    return () => {
      window.removeEventListener("resize", clear);
      window.removeEventListener("scroll", clear, true);
    };
  }, [hovered]);

  return { hovered, setHovered };
}

export function ReferencePreview({
  hovered,
  layerClassName = "z-50",
}: {
  hovered: HoveredReference | null;
  layerClassName?: string;
}) {
  if (!hovered) return null;

  const asset = hovered.reference.asset;
  const image = asset.poster ?? asset.src;

  return createPortal(
    <div
      data-testid="prompt-reference-preview"
      style={{
        position: "fixed",
        top: Math.max(
          12,
          Math.min(hovered.rect.top > 108 ? hovered.rect.top - 98 : hovered.rect.bottom + 8, window.innerHeight - 108),
        ),
        left: Math.max(12, Math.min(hovered.rect.left, window.innerWidth - 172)),
      }}
      className={`pointer-events-none relative aspect-video w-40 overflow-hidden rounded-xl bg-surface-inset ${layerClassName}`}
    >
      {asset.kind === "video" ? (
        <ReferenceHoverVideo asset={asset} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" decoding="async" className="size-full object-cover" />
      )}
    </div>,
    document.body,
  );
}
