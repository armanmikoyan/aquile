"use client";

import { assetKey } from "@/lib/media/utils";
import { useId, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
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
        className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-background/55 text-foreground/85 transition-colors hover:bg-background/75 hover:text-foreground after:absolute after:-inset-2.5"
        aria-label={`${STUDIO_COPY.controls.remove} ${asset.title}`}
      >
        <X weight="bold" className="size-3" />
      </button>
    </div>
  );
}

export function InputSlotRow({
  studio,
  slot,
  open,
  onOpen,
  onClose,
}: StudioScopedProps & { slot: InputSlot; open: boolean; onOpen: () => void; onClose: () => void }) {
  const task = studio.task;
  const summaryId = useId();
  const selected = referenceEntries(studio.inputs, [...studio.assets, ...studio.favorites], studio.presets).filter(
    (reference) => reference.input.role === slot.role,
  );
  const full = selected.length >= slot.max;
  const missing = slot.min > 0 && selected.length < slot.min && studio.validation.inputs.includes(slot.role);

  if (!task) return null;

  return (
    <div
      key={`${slot.role}-${studio.validation.version}`}
      className={cn(
        "mt-3 first:mt-0",
        !selected.length && "max-lg:flex max-lg:items-center max-lg:gap-2",
        missing && "field-shake",
      )}
    >
      <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-foreground/90">{slotLabel(task, slot.role)}</p>
          <p id={summaryId} className="mt-0.5 text-label text-muted-foreground">
            {slotSummary(task, slot)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StudioFieldBadge required={slot.min > 0} missing={missing} />
        </div>
      </div>
      <div className={cn("mt-2 flex flex-wrap gap-2", !selected.length && "max-lg:mt-0")}>
        <Popover open={open} onOpenChange={(next) => (next ? onOpen() : onClose())}>
          <PopoverTrigger asChild>
            <button
              type="button"
              data-studio-input-add
              disabled={full}
              aria-label={`${STUDIO_COPY.controls.addReference}: ${slotLabel(task, slot.role)}`}
              aria-describedby={summaryId}
              className="flex size-17.5 max-lg:size-11 flex-col items-center justify-center gap-1 rounded-lg bg-surface-inset text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus weight="bold" className="size-5 text-brand" />
              <span className="text-xs max-lg:sr-only">{STUDIO_COPY.controls.add}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent
            data-studio-picker
            aria-label={slotLabel(task, slot.role)}
            side="right"
            align="start"
            sideOffset={12}
            collisionPadding={12}
            className="flex h-[min(35rem,calc(100dvh-2rem))] w-[min(35rem,calc(100vw-2rem))] flex-col overflow-hidden lg:max-w-[var(--radix-popover-content-available-width)]"
          >
            <AssetPickerContent studio={studio} slot={slot} onClose={onClose} />
          </PopoverContent>
        </Popover>
        {selected.map(({ asset }) => (
          <AssetThumb key={asset.id} asset={asset} onRemove={() => studio.removeInput(asset.id)} />
        ))}
      </div>
    </div>
  );
}
