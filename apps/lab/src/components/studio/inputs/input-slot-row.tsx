"use client";

import { assetKey } from "@/lib/media/utils";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMediaLoaded } from "@/components/media-cache";
import { PlusIcon as Plus, XIcon as X } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { StudioFieldBadge } from "../studio-field-badge";
import { STUDIO_COPY } from "../constants";
import { referenceEntries, slotLabel, slotSummary } from "../utils";
import type { MediaItem } from "@/lib/media/types";
import type { StudioScopedProps } from "../types";
import type { InputSlot } from "@/lib/catalog/types";
import { AssetMedia } from "./asset-picker-items";
import { AssetPickerContent } from "./asset-picker-content";

function AssetThumb({ asset, onRemove }: { asset: MediaItem; onRemove: () => void }) {
  const [hovered, setHovered] = useState(false);
  const [failed, setFailed] = useState(false);
  const remembered = useMediaLoaded(assetKey(asset));
  const loaded = asset.kind === "audio" || remembered || failed;

  return (
    <div
      className="group relative size-17.5 overflow-hidden rounded-lg bg-surface-raised"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <AssetMedia asset={asset} sizes="70px" hovered={hovered} ready={loaded} onError={() => setFailed(true)} />
      <button
        type="button"
        onClick={onRemove}
        className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-background/55 text-foreground/85 transition-colors hover:bg-background/75 hover:text-foreground"
        aria-label={`${STUDIO_COPY.controls.remove} ${asset.title}`}
      >
        <X weight="bold" className="size-3" />
      </button>
    </div>
  );
}

function pickerAnchor(rect: DOMRect) {
  const gap = 12;
  const isMobile = window.innerWidth < 1024;
  const width = isMobile ? window.innerWidth - gap * 2 : Math.min(560, window.innerWidth - rect.right - gap * 2);
  const left = isMobile ? gap : rect.right + gap;
  const top = isMobile ? gap : Math.max(gap, rect.top);
  const height = isMobile
    ? Math.min(560, window.innerHeight - gap * 2)
    : Math.min(560, Math.max(240, window.innerHeight - top - gap));

  return { left, top, width, height };
}

export function InputSlotRow({
  studio,
  slot,
  open,
  onOpen,
  onClose,
}: StudioScopedProps & { slot: InputSlot; open: boolean; onOpen: () => void; onClose: () => void }) {
  const addRef = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const task = studio.task;
  const selected = referenceEntries(studio.inputs, [...studio.assets, ...studio.favorites], studio.presets).filter(
    (reference) => reference.input.role === slot.role,
  );
  const full = selected.length >= slot.max;
  const missing = slot.min > 0 && selected.length < slot.min && studio.validation.inputs.includes(slot.role);

  useEffect(() => {
    if (!open) return;

    const update = () => {
      const rect = addRef.current?.getBoundingClientRect();
      if (rect) setAnchor(pickerAnchor(rect));
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);

    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open]);

  if (!task) return null;

  return (
    <div key={`${slot.role}-${studio.validation.version}`} className={cn("mt-4 first:mt-3", missing && "field-shake")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-foreground/90">{slotLabel(task, slot.role)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{slotSummary(task, slot)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StudioFieldBadge required={slot.min > 0} missing={missing} />
        </div>
      </div>
      <div className="relative mt-2 flex flex-wrap gap-2">
        <button
          ref={addRef}
          type="button"
          data-studio-input-add
          onClick={() => {
            const rect = addRef.current?.getBoundingClientRect();
            if (rect) setAnchor(pickerAnchor(rect));
            onOpen();
          }}
          disabled={full}
          aria-label={`${STUDIO_COPY.controls.addReference}: ${slotLabel(task, slot.role)}`}
          className="flex size-17.5 flex-col items-center justify-center gap-1.5 rounded-lg bg-surface-inset text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface-hover disabled:hover:text-muted-foreground"
        >
          <Plus weight="bold" className="size-3.5" />
          <span className="text-xs">{STUDIO_COPY.controls.add}</span>
        </button>
        {selected.map(({ asset }) => (
          <AssetThumb key={asset.id} asset={asset} onRemove={() => studio.removeInput(asset.id)} />
        ))}
        {open && anchor
          ? createPortal(
              <>
                <div aria-hidden className="fixed inset-0 z-40" />
                <div
                  data-studio-picker
                  style={{
                    position: "fixed",
                    left: anchor.left,
                    top: anchor.top,
                    width: anchor.width,
                    height: anchor.height,
                  }}
                  className="z-50 flex flex-col overflow-hidden rounded-lg bg-surface-inset shadow-2xl"
                >
                  <AssetPickerContent studio={studio} slot={slot} onClose={onClose} />
                </div>
              </>,
              document.body,
            )
          : null}
      </div>
    </div>
  );
}
