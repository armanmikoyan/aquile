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

export function AssetThumb({ asset, onRemove }: { asset: MediaItem; onRemove?: () => void }) {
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
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="group/remove absolute right-0 top-0 flex size-11 items-start justify-end p-1 text-foreground/85 hover:text-foreground"
          aria-label={`${STUDIO_COPY.controls.remove} ${asset.title}`}
        >
          <span className="grid size-6 place-items-center rounded-full bg-background/55 transition-colors group-hover/remove:bg-background/75">
            <X weight="bold" className="size-3" />
          </span>
        </button>
      )}
    </div>
  );
}

export function InputSlotRow({
  studio,
  slot,
  compact,
  disabledReason,
  open,
  onOpen,
  onClose,
}: StudioScopedProps & {
  slot: InputSlot;
  compact?: boolean;
  disabledReason?: string;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const task = studio.task;
  const summaryId = useId();
  const references = referenceEntries(studio.inputs, [...studio.assets, ...studio.favorites], studio.presets).filter(
    (reference) => reference.input.role === slot.role,
  );
  const selected = references.filter((ref) => ref.asset.id !== studio.sceneId);
  const full = references.length >= slot.max;
  const missing = slot.min > 0 && references.length < slot.min && studio.validation.inputs.includes(slot.role);

  if (!task) return null;
  const label = studio.sceneId ? "Your character" : slotLabel(task, slot.role);

  return (
    <div
      key={`${slot.role}-${studio.validation.version}`}
      className={cn(!compact && "mt-3 first:mt-0", missing && "field-shake")}
    >
      {compact ? (
        <span id={summaryId} className="sr-only">
          {disabledReason ?? slotSummary(task, slot)}
        </span>
      ) : (
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-label font-medium text-foreground">{label}</p>
            <p id={summaryId} className="mt-0.5 text-2xs text-muted-foreground">
              {studio.sceneId
                ? "Add a clear image of the character to use in this scene."
                : (disabledReason ?? slotSummary(task, slot))}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <StudioFieldBadge required={slot.min > 0} missing={missing} />
          </div>
        </div>
      )}
      <div className={cn("flex flex-wrap gap-2", !compact && "mt-2")}>
        {(!full || (!studio.sceneId && !compact)) && (
          <Popover open={open} onOpenChange={(next) => (next ? onOpen() : onClose())}>
            <PopoverTrigger asChild>
              <button
                type="button"
                data-studio-input-add
                disabled={full || !!disabledReason}
                aria-label={`${STUDIO_COPY.controls.addReference}: ${label}`}
                aria-describedby={summaryId}
                className="flex size-17.5 flex-col items-center justify-center gap-1 rounded-lg border border-dotted border-border bg-surface-inset text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus weight="bold" className="size-5 text-muted-foreground" />
                <span className="text-2xs">{STUDIO_COPY.controls.add}</span>
              </button>
            </PopoverTrigger>
            <PopoverContent
              data-studio-picker
              aria-label={label}
              side="right"
              align="start"
              sideOffset={12}
              collisionPadding={12}
              className="flex h-[min(35rem,calc(100dvh-2rem))] w-[min(35rem,calc(100vw-2rem))] flex-col overflow-hidden lg:max-w-[var(--radix-popover-content-available-width)]"
            >
              <AssetPickerContent studio={studio} slot={slot} onClose={onClose} />
            </PopoverContent>
          </Popover>
        )}
        {selected.map(({ asset }) => (
          <AssetThumb key={asset.id} asset={asset} onRemove={() => studio.removeInput(asset.id)} />
        ))}
      </div>
      {compact && <p className="mt-1 text-center text-2xs text-muted-foreground">{label}</p>}
    </div>
  );
}
