"use client";

import { useEffect, useMemo } from "react";
import { Link } from "@/components/link";
import { SidebarIcon as PanelLeft } from "@phosphor-icons/react/ssr";
import { BrandMark, BrandWordmark } from "@/components/brand";
import { useSessionUser } from "@/components/auth/hooks";
import { loginHref } from "@/lib/auth/utils";
import { Button } from "@/ui/button";
import { cn } from "cn";
import { NAV_COPY } from "./constants";
import { hydrateMegaMenus, useMegaMenu } from "./hooks";
import { MegaMenuPanel } from "./mega-menu-panel";
import { NavMenuLinks } from "./nav-menu-links";
import { NavNotifications } from "./nav-notifications";
import type { TopNavProps } from "./types";

const studioHref = "/create/video";

function GetStarted() {
  const { user } = useSessionUser();
  return (
    <Button
      asChild
      className="relative h-9 justify-self-end px-2.5 after:absolute after:-inset-y-1 after:inset-x-0 max-[22rem]:px-2 sm:px-4 lg:hidden"
    >
      <Link href={user ? studioHref : loginHref(studioHref, "")}>
        <span className="text-label max-[22rem]:text-2xs">{NAV_COPY.getStarted}</span>
      </Link>
    </Button>
  );
}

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
        <div className="grid h-full w-full grid-cols-[minmax(auto,1fr)_auto_minmax(auto,1fr)] items-center gap-1 px-2 sm:px-4 lg:flex lg:gap-2 lg:pr-2 lg:pl-8">
          <button
            type="button"
            ref={menuButtonRef}
            onClick={onOpenMenu}
            aria-label={NAV_COPY.openNavigation}
            className="-ml-1 grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground lg:hidden"
          >
            <PanelLeft weight="bold" className="size-5 lg:size-4.5" strokeWidth={1.8} />
          </button>
          <Link
            href="/"
            aria-label={NAV_COPY.home}
            className="group/home flex h-11 shrink-0 items-center justify-self-center gap-1.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 lg:-ml-3 lg:size-11 lg:justify-center"
          >
            <span className="relative size-7 shrink-0 sm:size-8">
              <BrandMark className="size-full" />
              <BrandMark
                playful
                className="absolute inset-0 size-full opacity-0 group-hover/home:opacity-100 group-focus-visible/home:opacity-100 motion-safe:transition-opacity motion-safe:duration-150"
              />
            </span>
            <BrandWordmark className="h-auto w-26 max-[22rem]:w-22 sm:w-30 lg:hidden" />
          </Link>

          <NavMenuLinks menus={menus} menu={menu} />

          <GetStarted />
          <div className="ml-auto hidden lg:block">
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
