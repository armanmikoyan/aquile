"use client";

import { useMobile } from "@/hooks/use-mobile";
import { useState, type ReactNode } from "react";
import { cn } from "cn";
import type { ModelOption } from "@/lib/catalog/types";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import { MODEL_PICKER_COPY } from "./constants";
import { ListPicker } from "./model-list-picker";
import { DetailedPicker } from "./model-detailed-picker";

type ModelPickerVariant = "list" | "detailed";

type ModelPickerProps = {
  models: readonly ModelOption[];
  value: string;
  onChange: (id: string) => void;
  children: ReactNode;
  footer?: ReactNode;
  variant?: ModelPickerVariant;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  className?: string;
  isUnavailable?: (model: ModelOption) => boolean;
  unavailableTooltip?: (model: ModelOption) => string;
};

export function ModelPicker({
  models,
  value,
  onChange,
  children,
  footer,
  variant = "list",
  side = "right",
  align = "start",
  className,
  isUnavailable,
  unavailableTooltip,
}: ModelPickerProps) {
  const mobile = useMobile();
  const [open, setOpen] = useState(false);
  const select = (id: string) => {
    const model = models.find((item) => item.id === id);

    if (model && isUnavailable?.(model)) return;

    onChange(id);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        onOpenAutoFocus={
          mobile
            ? (event) => {
                event.preventDefault();
                (event.target as HTMLElement).focus({ preventScroll: true });
              }
            : undefined
        }
        side={side}
        align={align}
        sideOffset={8}
        collisionPadding={8}
        aria-label={MODEL_PICKER_COPY.dialogLabel}
        className={cn(
          "max-w-[var(--radix-popover-content-available-width)] overflow-hidden p-0",
          variant === "detailed" ? "w-[48rem]" : "w-[22rem]",
          className,
        )}
      >
        {!mobile && variant === "detailed" ? (
          <DetailedPicker
            models={models}
            value={value}
            footer={footer}
            isUnavailable={isUnavailable}
            unavailableTooltip={unavailableTooltip}
            onSelect={select}
          />
        ) : (
          <ListPicker
            models={models}
            value={value}
            footer={footer}
            isUnavailable={isUnavailable}
            unavailableTooltip={unavailableTooltip}
            onSelect={select}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}
