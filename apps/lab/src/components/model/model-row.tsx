"use client";

import { CheckIcon as Check } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import type { ModelOption } from "@/lib/catalog/types";
import { formatDurationRange, formatRate } from "@/components/studio/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/ui/tooltip";
import { MODEL_BADGE_TONES, MODEL_PICKER_COPY } from "./constants";
import { ModelMark } from "./model-mark";

export function ModelRow({
  model,
  selected,
  unavailable = false,
  unavailableTooltip,
  detailed = false,
  showVendor = true,
  minimal = false,
  plainMark = false,
  onPreview,
  onPreviewEnd,
  onSelect,
}: {
  model: ModelOption;
  selected: boolean;
  unavailable?: boolean;
  unavailableTooltip?: string;
  detailed?: boolean;
  showVendor?: boolean;
  minimal?: boolean;
  plainMark?: boolean;
  onPreview?: (id: string) => void;
  onPreviewEnd?: () => void;
  onSelect: (id: string) => void;
}) {
  const row = (
    <button
      type="button"
      disabled={unavailable}
      aria-pressed={selected}
      onClick={() => onSelect(model.id)}
      onPointerEnter={!unavailable && onPreview ? () => onPreview(model.id) : undefined}
      onPointerOut={
        !unavailable && onPreviewEnd
          ? (event) => {
              if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
              onPreviewEnd();
            }
          : undefined
      }
      onFocus={!unavailable && onPreview ? () => onPreview(model.id) : undefined}
      className={cn(
        "group/model flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left outline-none transition-colors",
        unavailable ? "cursor-not-allowed opacity-60" : "hover:bg-surface-hover focus-visible:bg-surface-hover",
        selected && !unavailable && "bg-surface-hover",
      )}
    >
      {minimal ? (
        <span className="contents xl:hidden">
          <ModelMark vendor={model.vendor} size={detailed ? "lg" : "md"} plain={plainMark} />
        </span>
      ) : (
        <ModelMark vendor={model.vendor} size={detailed ? "lg" : "md"} plain={plainMark} />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-1.5">
          <span
            className={cn(
              detailed ? "truncate text-xs" : "min-w-0 wrap-anywhere text-xs",
              selected
                ? "font-semibold text-foreground"
                : cn("font-medium text-muted-foreground", !unavailable && "group-hover/model:text-foreground"),
            )}
          >
            {model.displayName}
          </span>
          {model.badge ? <ModelBadge label={model.badge} /> : null}
          {unavailable ? <ModelBadge label={MODEL_PICKER_COPY.unavailable} /> : null}
          {selected ? <Check weight="bold" className="size-3.5 shrink-0 text-brand" /> : null}
        </span>
        {showVendor ? (
          <span className={cn("truncate text-2xs text-muted-foreground", minimal && "xl:hidden")}>
            {model.vendor?.name ?? MODEL_PICKER_COPY.other}
          </span>
        ) : null}
        {detailed ? (
          <span className="flex flex-col gap-0.5 xl:hidden">
            <span className="mt-0.5 leading-relaxed text-muted-foreground">{model.summary}</span>
            <span className="mt-1 flex flex-wrap gap-1">
              {model.capabilities.resolutions.slice(0, 3).map((resolution) => (
                <span
                  key={resolution}
                  className="rounded-sm border border-border px-1 py-px text-2xs text-muted-foreground"
                >
                  {resolution}
                </span>
              ))}
              {model.capabilities.modes.includes("video") && model.capabilities.durationsSeconds.length > 0 ? (
                <span className="rounded-sm border border-border px-1 py-px text-2xs text-muted-foreground">
                  {formatDurationRange(model.capabilities.durationsSeconds)}
                </span>
              ) : null}
              {model.capabilities.audio ? (
                <span className="rounded-sm border border-border px-1 py-px text-2xs text-muted-foreground">
                  {MODEL_PICKER_COPY.nativeAudio}
                </span>
              ) : null}
            </span>
          </span>
        ) : null}
      </span>
      <span className={cn("shrink-0 text-xs font-medium tabular-nums text-muted-foreground", minimal && "xl:hidden")}>
        {formatRate(model)}
      </span>
    </button>
  );

  if (!unavailable || !unavailableTooltip) return row;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="block cursor-not-allowed">{row}</span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        {unavailableTooltip}
      </TooltipContent>
    </Tooltip>
  );
}

export function ModelBadge({ label }: { label: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-1.5 py-0.5 text-2xs leading-none font-medium",
        MODEL_BADGE_TONES[label] ?? MODEL_BADGE_TONES.Soon,
      )}
    >
      {label}
    </span>
  );
}
