import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import { CaretDownIcon, CheckIcon, FilmSlateIcon, ImageIcon, WaveformIcon } from "@phosphor-icons/react/ssr";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { COMPOSER_COPY, MODE_OPTIONS } from "./constants";
import type { ComposerModeSwitchProps } from "./types";

export function ComposerModeSwitch({ mode, onSwitch }: ComposerModeSwitchProps) {
  return (
    <div className="hidden lg:flex items-center px-1.5 pb-1 pt-1">
      <SegmentedTabs
        value={mode}
        onValueChange={onSwitch}
        options={MODE_OPTIONS}
        ariaLabel={COMPOSER_COPY.modeLabel}
        className="w-fit"
        listClassName="bg-transparent"
      />
    </div>
  );
}

const modeIcons = { video: FilmSlateIcon, image: ImageIcon, audio: WaveformIcon };

export function ComposerModeMenu({ mode, onSwitch }: ComposerModeSwitchProps) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${COMPOSER_COPY.modeLabel}, ${COMPOSER_COPY.modeLabels[mode]}`}
          className="flex h-control shrink-0 items-center gap-1 rounded-lg px-2 text-2xs font-medium hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-foreground/40 lg:hidden"
        >
          {COMPOSER_COPY.modeLabels[mode]}
          <CaretDownIcon aria-hidden weight="bold" className="size-3 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        aria-label={COMPOSER_COPY.modeLabel}
        side="top"
        className="p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.target as HTMLElement).focus({ preventScroll: true });
        }}
      >
        <div className="px-2">
          {MODE_OPTIONS.map(({ value, label }) => {
            const Icon = modeIcons[value];
            return (
              <button
                key={value}
                type="button"
                aria-pressed={value === mode}
                className="flex h-control w-full items-center gap-2 rounded-lg px-2.5 text-2xs font-medium hover:bg-surface-hover aria-pressed:bg-surface-hover aria-pressed:text-foreground"
                onClick={() => {
                  setOpen(false);
                  if (value !== mode) onSwitch(value);
                }}
              >
                <Icon aria-hidden className="size-4 text-muted-foreground" />
                {label}
                {value === mode && <CheckIcon aria-hidden weight="bold" className="ml-auto size-4 text-brand" />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
