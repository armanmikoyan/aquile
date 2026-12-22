"use client";

import { useEffect, useMemo } from "react";
import { Link } from "@/components/link";
import { SidebarIcon as PanelLeft } from "@phosphor-icons/react/ssr";
import { BrandMark } from "@/components/brand";
import { cn } from "cn";
import { NAV_COPY } from "./constants";
import { hydrateMegaMenus, useMegaMenu } from "./hooks";
import { MegaMenuPanel } from "./mega-menu-panel";
import { NavMenuLinks } from "./nav-menu-links";
import { NavNotifications } from "./nav-notifications";
import type { TopNavProps } from "./types";

export function TopNav({ onOpenMenu, menuButtonRef, menus: serialized, notifications = [] }: TopNavProps) {
  const menus = useMemo(() => hydrateMegaMenus(serialized), [serialized]);
  const menu = useMegaMenu(menus[0]?.key);
  const activeMenu = menus.find((item) => item.key === menu.openMenu) ?? null;

  useEffect(() => {
    if (activeMenu) window.dispatchEvent(new Event("nav-menu-open"));
  }, [activeMenu]);

  return (
    <>
      <div
        aria-hidden
        className={cn(
          "pointer-events-none fixed inset-0 z-30 bg-background/80 transition-opacity duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none",
          activeMenu ? "opacity-100" : "opacity-0",
        )}
      />
      <header
        className="sticky top-0 z-40 h-12 border-b border-border bg-background"
        onMouseLeave={(event) => menu.leave(event.clientX)}
      >
        <div className="flex h-full w-full items-center gap-2 pl-3 pr-2 sm:pl-5 lg:pl-8">
          <button
            type="button"
            ref={menuButtonRef}
            onClick={onOpenMenu}
            aria-label={NAV_COPY.openNavigation}
            className="-ml-1 grid size-11 md:size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground lg:hidden"
          >
            <PanelLeft weight="bold" className="size-4.5" strokeWidth={1.8} />
          </button>
          <Link
            href="/"
            aria-label={NAV_COPY.home}
            className="-ml-3 shrink-0 rounded-lg py-1 pr-1.5 pl-2.5 outline-none transition-colors hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-foreground/30"
          >
            <BrandMark className="size-7 sm:size-8" />
          </Link>

          <NavMenuLinks menus={menus} menu={menu} />

          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-1.5 lg:flex-none">
            <NavNotifications notifications={notifications} />
          </div>
        </div>

        {activeMenu ? (
          <div
            onMouseEnter={menu.cancelClose}
            onMouseLeave={(event) => menu.leave(event.clientX)}
            className="hidden lg:block"
          >
            <MegaMenuPanel
              menus={menus}
              menu={activeMenu}
              onClose={menu.close}
              left={menu.panelLeft}
              width={menu.panelWidth}
              onHold={menu.hold}
            />
          </div>
        ) : null}
      </header>
    </>
  );
}
