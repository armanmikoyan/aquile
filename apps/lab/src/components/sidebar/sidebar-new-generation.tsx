"use client";

import { Link } from "@/components/link";
import { PlusIcon as Plus } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { CTA_BEVEL, SIDEBAR_COPY } from "./constants";
import { RailTooltip } from "./rail-tooltip";
import type { SidebarNewGenerationProps } from "./types";

export function SidebarNewGeneration({ expanded, showToggle, onNavigate }: SidebarNewGenerationProps) {
  return (
    <RailTooltip expanded={expanded} label={SIDEBAR_COPY.newGeneration}>
      <Link
        href="/create/video"
        onClick={onNavigate}
        aria-label={SIDEBAR_COPY.newGeneration}
        className={cn(
          "group relative mb-4 flex h-8 w-full shrink-0 items-center gap-2 self-start overflow-hidden rounded-lg bg-brand px-2 text-xs font-semibold text-brand-foreground transition-[max-width,opacity,transform,background-color] duration-260 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-brand-hover active:scale-97 motion-reduce:transition-none",
          showToggle ? "self-center" : "h-11 mb-3 gap-2.5 px-2.25",
          expanded
            ? showToggle
              ? "max-w-full"
              : "max-w-[calc(100%-2.75rem)]"
            : "max-w-9 justify-center gap-0 [&_span]:hidden",
        )}
        style={{ boxShadow: CTA_BEVEL }}
      >
        <Plus weight="bold" className="size-5 shrink-0 lg:size-4" />
        <span
          className={cn(
            "truncate transition-opacity duration-200 motion-reduce:transition-none",
            expanded ? "opacity-100" : "opacity-0",
          )}
        >
          {SIDEBAR_COPY.newGeneration}
        </span>
      </Link>
    </RailTooltip>
  );
}
