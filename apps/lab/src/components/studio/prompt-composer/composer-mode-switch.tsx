import { CaretDownIcon } from "@phosphor-icons/react/ssr";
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

export function ComposerModeMenu({ mode, onSwitch }: ComposerModeSwitchProps) {
  return (
    <div className="relative flex h-11 shrink-0 items-center gap-1 rounded-lg px-2 text-label font-medium hover:bg-surface-hover focus-within:ring-2 focus-within:ring-foreground/40 lg:hidden">
      <span aria-hidden>{COMPOSER_COPY.modeLabels[mode]}</span>
      <CaretDownIcon aria-hidden weight="bold" className="size-3 text-muted-foreground" />
      <select
        aria-label={COMPOSER_COPY.modeLabel}
        className="absolute inset-0 size-full cursor-pointer text-base opacity-0"
        value={mode}
        onChange={(event) => {
          const next = MODE_OPTIONS.find((option) => option.value === event.target.value);
          if (next && next.value !== mode) onSwitch(next.value);
        }}
      >
        {MODE_OPTIONS.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}
