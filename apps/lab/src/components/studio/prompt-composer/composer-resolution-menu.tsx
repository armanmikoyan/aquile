"use client";

import { CaretDownIcon as ChevronDown, FrameCornersIcon as FrameCorners } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { cn } from "cn";
import { COMPOSER_COPY } from "./constants";
import type { ComposerProps } from "./types";

export function ComposerResolutionMenu({ composer: { resolution, setResolution, resolutionOptions } }: ComposerProps) {
  if (resolutionOptions.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="gap-1.5 lg:text-xs font-normal text-muted-foreground hover:bg-surface-hover hover:text-foreground"
        >
          <FrameCorners weight="bold" className="size-3.5" />
          {resolution}
          <ChevronDown weight="bold" className="size-3 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-40 p-1">
        <DropdownMenuLabel>{COMPOSER_COPY.resolution}</DropdownMenuLabel>
        {resolutionOptions.map((value) => (
          <DropdownMenuItem
            key={value}
            onSelect={() => setResolution(value)}
            className={cn("gap-2", resolution === value && "bg-surface-hover text-foreground")}
          >
            {value}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
