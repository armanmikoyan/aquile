"use client";

import { useEffect, useMemo } from "react";
import { Link } from "@/components/link";
import { CoinsIcon, SidebarSimpleIcon } from "@phosphor-icons/react/ssr";
import { GiftOffer } from "./gift-offer";
import { BrandMark, BrandWordmark } from "@/components/brand";
import { cn } from "cn";
import { NAV_COPY } from "./constants";
import { hydrateMegaMenus, useMegaMenu } from "./hooks";
import { MegaMenuPanel } from "./mega-menu-panel";
import { NavMenuLinks } from "./nav-menu-links";
import type { TopNavProps } from "./types";

export function TopNav({ onOpenMenu, menuButtonRef, menus: serialized }: TopNavProps) {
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
        <div className="grid h-full w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 px-2 sm:px-4 lg:px-2">
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              ref={menuButtonRef}
              onClick={onOpenMenu}
              aria-label={NAV_COPY.openNavigation}
              className="-ml-1 grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground lg:hidden"
            >
              <SidebarSimpleIcon weight="light" className="size-5" />
            </button>
            <div className="@container/tools min-w-0 flex-1">
              <NavMenuLinks menus={menus} menu={menu} />
            </div>
          </div>
          <Link
            href="/"
            aria-label={NAV_COPY.home}
            className="group/home flex h-11 shrink-0 items-center justify-self-center gap-1.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
          >
            <BrandMark className="size-7 sm:size-8 transition-[filter] group-hover/home:brightness-125 group-focus-visible/home:brightness-125 motion-reduce:transition-none" />
            <BrandWordmark className="h-6.5! w-auto max-[22rem]:h-6! sm:h-7.5!" />
          </Link>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {process.env.NODE_ENV === "development" && <GiftOffer />}
            <Link
              href="/pricing"
              aria-label="Pricing — 30% off"
              className="flex h-10 shrink-0 items-center rounded-lg transition-[filter] hover:brightness-125 focus-visible:outline-2 focus-visible:outline-brand"
            >
              <span className="relative flex h-8 items-center gap-1.5 rounded-lg bg-brand/5 px-3 max-sm:px-2 max-sm:gap-1">
                <span aria-hidden className="absolute inset-0 rounded-lg border border-brand/60 drop-shadow-brand-glow" />
                <CoinsIcon
                  weight="regular"
                  strokeWidth={1.8}
                  className="size-4 text-brand-secondary max-[22rem]:hidden"
                  aria-hidden
                />
                <span className="studio-nav-label text-foreground">Pricing</span>
                <span className="status-badge absolute top-full left-1/2 h-3.5 -translate-x-1/2 -translate-y-1/2 -skew-x-12 rounded-sm bg-offer py-0 text-3xs font-bold leading-none text-media-foreground">
                  30% OFF
                </span>
              </span>
            </Link>
          </div>
        </div>

        {activeMenu ? (
          <div onMouseEnter={menu.cancelClose} onMouseLeave={(event) => menu.leave(event.clientX)}>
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
