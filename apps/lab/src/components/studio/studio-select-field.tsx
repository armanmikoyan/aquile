"use client";

import { CaretDownIcon as ChevronDown } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { cn } from "cn";
import { StudioField } from "./studio-field";
import type { StudioSelectFieldProps } from "./types";

export function StudioSelectField({ label, icon, value, options, onChange, contentClassName }: StudioSelectFieldProps) {
  const selected = options.find((option) => option.value === value) ?? options[0];

  return (
    <StudioField label={label} icon={icon}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="lg"
            className="mt-2 w-full justify-between bg-surface-inset font-normal hover:bg-surface-hover"
          >
            <span className="flex min-w-0 items-center gap-2">
              {selected?.icon}
              <span className="truncate">{selected?.label}</span>
            </span>
            <ChevronDown weight="bold" className="size-3.5 text-muted-foreground/80" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" className={cn("p-1", contentClassName)}>
          <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
            {options.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.row ?? (
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    {option.icon ? <span className="shrink-0">{option.icon}</span> : null}
                    <span className="truncate font-medium text-foreground">{option.label}</span>
                    {option.hint ? <span className="truncate text-muted-foreground">{option.hint}</span> : null}
                  </span>
                )}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </StudioField>
  );
}
