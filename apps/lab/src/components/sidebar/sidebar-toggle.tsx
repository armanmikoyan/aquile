"use client";

import { SidebarSimpleIcon as PanelLeftClose, SidebarSimpleIcon as PanelLeftOpen } from "@phosphor-icons/react/ssr";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/ui/tooltip";
import { SIDEBAR_COPY } from "./constants";
import type { SidebarToggleProps } from "./types";

export function SidebarToggle({ expanded, onToggle }: SidebarToggleProps) {
  const label = expanded ? SIDEBAR_COPY.collapse : SIDEBAR_COPY.expand;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onToggle}
          aria-label={label}
          aria-expanded={expanded}
          className="my-1.5 grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/30"
        >
          {expanded ? (
            <PanelLeftClose className="size-4.5" strokeWidth={1.9} />
          ) : (
            <PanelLeftOpen className="size-4.5" strokeWidth={1.9} />
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
