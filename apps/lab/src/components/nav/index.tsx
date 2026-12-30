"use client";

import { useEffect, useMemo } from "react";
import { Link } from "@/components/link";
import { SidebarSimpleIcon } from "@phosphor-icons/react/ssr";
import { BrandMark, BrandWordmark } from "@/components/brand";
import { useSessionUser } from "@/components/auth/hooks";
import { loginHref } from "@/lib/auth/utils";
import { Button } from "@/ui/button";
import { cn } from "cn";
import { NAV_COPY } from "./constants";
import { hydrateMegaMenus, useMegaMenu } from "./hooks";
import { MegaMenuPanel } from "./mega-menu-panel";
import { NavMenuLinks } from "./nav-menu-links";
import type { TopNavProps } from "./types";

const mobileBrandHeight = "h-7.5! max-[22rem]:h-6.5! sm:h-8.5!";
const studioHref = "/create/video";

function GetStarted() {
  const { user, loading } = useSessionUser();
  if (user || loading) return null;
  return (
    <Button asChild size="compact" className="shrink-0 max-sm:px-2 max-sm:text-xs">
      <Link href={loginHref(studioHref, "")}>{NAV_COPY.getStarted}</Link>
    </Button>
  );
}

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
        <div className="flex h-full w-full items-center gap-1 px-2 sm:px-4 lg:flex lg:gap-2 lg:pr-2 lg:pl-8">
          <button
            type="button"
            ref={menuButtonRef}
            onClick={onOpenMenu}
            aria-label={NAV_COPY.openNavigation}
            className="-ml-1 grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground lg:hidden"
          >
            <SidebarSimpleIcon weight="light" className="size-5" />
          </button>
          <Link
            href="/"
            aria-label={NAV_COPY.home}
            className="group/home flex h-11 shrink-0 items-center justify-self-center gap-1.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 lg:-ml-3 lg:size-11 lg:justify-center"
          >
            <BrandMark className="size-8 sm:size-9 transition-[filter] group-hover/home:brightness-125 group-focus-visible/home:brightness-125 motion-reduce:transition-none" />
            <BrandWordmark className={cn(mobileBrandHeight, "w-auto max-sm:hidden lg:hidden")} />
          </Link>

          <NavMenuLinks menus={menus} menu={menu} />

          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/pricing"
              aria-label="Pricing — 30% off all models for a limited time"
              className="relative isolate flex h-8 items-center gap-2 overflow-hidden rounded-lg bg-[#07232c] pr-2 pl-12 text-xs font-semibold whitespace-nowrap text-brand ring-1 ring-brand/25 transition-colors ring-inset hover:ring-brand/60 sm:pr-3 sm:pl-14"
            >
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-24 bg-[url('/navbar-android.webp')] bg-cover bg-left mask-r-from-50% mask-r-to-100% sm:w-27"
              />
              <span>
                30% off<span className="max-sm:hidden"> all models</span>
              </span>
              <span className="border-l border-brand/30 pl-2 font-medium text-foreground max-md:hidden">
                Limited time
              </span>
            </Link>
            <GetStarted />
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
