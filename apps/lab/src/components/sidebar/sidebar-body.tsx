"use client";

import { useMemo } from "react";
import { cn } from "cn";
import { NavNotifications } from "@/components/nav/nav-notifications";
import { SIDEBAR_COPY } from "./constants";
import { hydrateSidebarLinks, useIsActive } from "./hooks";
import { SidebarAccountTrigger } from "./sidebar-account-trigger";
import { SidebarInlineAccount } from "./sidebar-inline-account";
import { SidebarLinks } from "./sidebar-links";
import { SidebarNewGeneration } from "./sidebar-new-generation";
import type { SidebarBodyProps } from "./types";

export function SidebarBody({
  expanded,
  showToggle = true,
  onNavigate,
  inlineAccount = false,
  config,
  balance,
}: SidebarBodyProps) {
  const isActive = useIsActive();
  const { primaryLinks, secondaryLinks, accountLinks } = useMemo(() => hydrateSidebarLinks(config), [config]);
  const creation = primaryLinks.filter((link) => link.href.startsWith("/create/"));
  const library = primaryLinks.filter((link) => !link.href.startsWith("/create/"));

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center">
      <SidebarNewGeneration expanded={expanded} showToggle={showToggle} onNavigate={onNavigate} />

      <nav aria-label={SIDEBAR_COPY.studio} className="flex w-full shrink-0 flex-col gap-1.5">
        <SidebarLinks
          links={creation}
          expanded={expanded}
          rail={showToggle}
          isActive={isActive}
          onNavigate={onNavigate}
        />
        {library.length > 0 && (
          <div role="group" aria-label={SIDEBAR_COPY.library} className="mt-2">
            <SidebarLinks
              links={library}
              expanded={expanded}
              rail={showToggle}
              isActive={isActive}
              onNavigate={onNavigate}
            />
          </div>
        )}
      </nav>

      <div className="mt-auto flex w-full shrink-0 flex-col gap-1.5 pt-4">
        <SidebarLinks
          links={secondaryLinks}
          expanded={expanded}
          rail={showToggle}
          isActive={isActive}
          onNavigate={onNavigate}
        />
        {!showToggle && <NavNotifications sidebar onNavigate={onNavigate} />}

        <div
          className={cn(
            "my-2 h-px w-full max-w-9 self-start bg-border transition-[max-width] duration-260 motion-reduce:transition-none",
            expanded ? (showToggle ? "max-w-45" : "max-w-full") : "max-w-9",
          )}
        />

        {expanded && inlineAccount ? (
          <SidebarInlineAccount onNavigate={onNavigate} balance={balance} accountLinks={accountLinks} />
        ) : (
          <SidebarAccountTrigger
            expanded={expanded}
            showToggle={showToggle}
            balance={balance}
            accountLinks={accountLinks}
          />
        )}
      </div>
    </div>
  );
}
