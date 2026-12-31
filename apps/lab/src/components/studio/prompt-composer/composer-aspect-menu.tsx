"use client";

import { CaretDownIcon as ChevronDown } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { COMPOSER_COPY } from "./constants";
import { cn } from "cn";
import type { ComposerProps } from "./types";

export function ComposerAspectMenu({ composer: { aspect, setAspect, aspectOptions } }: ComposerProps) {
  const shape = aspectOptions.find((ratio) => ratio.value === aspect);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="gap-1.5 lg:text-xs font-normal text-muted-foreground hover:bg-surface-hover hover:text-foreground"
        >
          <span
            className="rounded-xs border border-current opacity-80"
            style={{ width: shape?.width ?? "0.75rem", height: shape?.height ?? "0.75rem" }}
          />
          {aspect}
          <ChevronDown weight="bold" className="size-3 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48 p-1">
        <DropdownMenuLabel>{COMPOSER_COPY.aspectRatio}</DropdownMenuLabel>
        {aspectOptions.map((ratio) => (
          <DropdownMenuItem
            key={ratio.value}
            onSelect={() => setAspect(ratio.value)}
            className={cn("gap-2", aspect === ratio.value && "bg-surface-hover text-foreground")}
          >
            <span
              className="rounded-xs border border-current opacity-80"
              style={{ width: ratio.width, height: ratio.height }}
            />
            <span>{ratio.value}</span>
            <span className="ml-auto text-muted-foreground">{ratio.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
