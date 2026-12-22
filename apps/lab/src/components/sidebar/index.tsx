"use client";

import { cn } from "cn";
import { useLiveBalance } from "@/lib/billing/balance-store";
import { SidebarBody } from "./sidebar-body";
import { SidebarToggle } from "./sidebar-toggle";
import type { SidebarProps } from "./types";

export function Sidebar({ expanded, onToggle, config, balance }: SidebarProps) {
  const liveBalance = useLiveBalance(balance);

  return (
    <div className="sticky top-0 z-50 hidden h-[calc(100dvh-var(--consent-height,0px))] shrink-0 lg:block">
      <aside
        className={cn(
          "no-scrollbar flex h-full flex-col overflow-x-hidden overflow-y-auto overscroll-contain border-r border-border bg-background px-2.5 pb-2.5 pt-0 transition-[width] duration-260 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          expanded ? "w-46" : "w-14.25",
        )}
      >
        <SidebarBody expanded={expanded} config={config} balance={liveBalance} />
      </aside>
      <SidebarToggle expanded={expanded} onToggle={onToggle} />
    </div>
  );
}
