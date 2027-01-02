"use client";

import { Link } from "@/components/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "cn";
import { useHoverIndicator } from "@/hooks/use-hover-indicator";
import { INSTANT_TRANSITION, LAYOUT_SPRING } from "@/motion/constants";
import { NAV_COPY } from "./constants";
import type { NavMenuLinksProps } from "./types";

export function NavMenuLinks({ menus, menu }: NavMenuLinksProps) {
  const { containerRef, indicator, show } = useHoverIndicator();
  const reduceMotion = useReducedMotion();
  const pathname = usePathname();
  const activeKey = menus.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.key;
  const move = indicator.instant ? INSTANT_TRANSITION : LAYOUT_SPRING;

  return (
    <nav aria-label={NAV_COPY.tools} className="hidden w-fit items-center @min-[14rem]/tools:flex">
      <Link
        href="/"
        aria-current={pathname === "/" ? "page" : undefined}
        onMouseEnter={menu.close}
        onFocus={menu.close}
        onClick={menu.close}
        className={cn(
          "studio-nav-label flex h-8 items-center rounded-lg px-1.5 @min-[16rem]/tools:px-2.5 transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none",
          pathname === "/" ? "text-brand" : "text-muted-foreground hover:text-foreground",
        )}
      >
        {NAV_COPY.homeLink}
      </Link>
      <div ref={containerRef} className="relative flex items-center gap-0.5 p-1">
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 rounded-xl bg-surface-inset transition-opacity duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none",
            menu.openMenu ? "opacity-100" : "opacity-0",
          )}
        />
        <motion.span
          aria-hidden
          initial={false}
          animate={{
            x: indicator.x,
            width: indicator.width,
            opacity: menu.openMenu ? 1 : 0,
            y: "-50%",
          }}
          transition={reduceMotion ? INSTANT_TRANSITION : { x: move, width: move, opacity: { duration: 0.2 } }}
          className="pointer-events-none absolute top-1/2 left-0 h-8 rounded-lg bg-foreground/8"
        />
        {menus.map((item) => {
          const open = menu.openMenu === item.key;
          const selected = item.key === activeKey;
          return (
            <div
              key={item.key}
              ref={menu.registerTrigger(item.key)}
              className="relative shrink-0 whitespace-nowrap"
              onMouseEnter={(event) => {
                show(event.currentTarget, menu.openMenu === null);
                menu.open(item.key);
              }}
              onMouseLeave={menu.scheduleClose}
            >
              <Link
                href={item.href}
                onFocus={(event) => {
                  if (event.currentTarget.parentElement) {
                    show(event.currentTarget.parentElement, menu.openMenu === null);
                  }
                  menu.open(item.key);
                }}
                onClick={menu.close}
                aria-expanded={open}
                aria-current={selected ? "page" : undefined}
                data-active={selected || undefined}
                className={cn(
                  "relative after:absolute after:-inset-x-px after:-inset-y-2 flex h-8 items-center rounded-lg studio-nav-label px-1.5 @min-[16rem]/tools:px-2.5 transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:text-foreground motion-reduce:transition-none",
                  selected ? "text-brand hover:text-brand" : open ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {item.label}
              </Link>
            </div>
          );
        })}
      </div>
      <Link
        href="/mcp"
        aria-current={pathname === "/mcp" ? "page" : undefined}
        onMouseEnter={menu.close}
        onFocus={menu.close}
        onClick={menu.close}
        className={cn(
          "studio-nav-label hidden h-8 items-center rounded-lg px-2.5 transition-colors hover:text-foreground @min-[24rem]/tools:flex",
          pathname === "/mcp" ? "text-brand" : "text-muted-foreground",
        )}
      >
        MCP
      </Link>
    </nav>
  );
}
