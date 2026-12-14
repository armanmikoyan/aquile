"use client";

import { Suspense, use, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebar } from "@/components/sidebar/mobile-sidebar";
import { TopNav } from "@/components/nav";
import type { SerializedMegaMenu } from "@/components/nav/types";
import type { SiteSidebarEntry } from "@/components/site/types";

/** Chrome data resolved at request time, shared by the nav, sidebar and drawer. */
export type AppShellChrome = {
  navMenus?: SerializedMegaMenu[];
  sidebar?: SiteSidebarEntry | null;
};

export type AppShellProps = {
  children: ReactNode;
  chromePromise: Promise<AppShellChrome>;
  navSession?: ReactNode;
  sidebarBalance?: ReactNode;
};

type ChromeSidebarProps = {
  chromePromise: Promise<AppShellChrome>;
  expanded: boolean;
  onToggle: () => void;
  balanceSlot?: ReactNode;
};

function ChromeSidebar({ chromePromise, expanded, onToggle, balanceSlot }: ChromeSidebarProps) {
  const { sidebar } = use(chromePromise);

  return <Sidebar expanded={expanded} onToggle={onToggle} config={sidebar} balanceSlot={balanceSlot} />;
}

type ChromeTopNavProps = {
  chromePromise: Promise<AppShellChrome>;
  onOpenMenu: () => void;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
  sessionSlot?: ReactNode;
};

function ChromeTopNav({ chromePromise, onOpenMenu, menuButtonRef, sessionSlot }: ChromeTopNavProps) {
  const { navMenus } = use(chromePromise);

  return <TopNav onOpenMenu={onOpenMenu} menuButtonRef={menuButtonRef} menus={navMenus} sessionSlot={sessionSlot} />;
}

type ChromeMobileSidebarProps = {
  chromePromise: Promise<AppShellChrome>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
  balanceSlot?: ReactNode;
};

function ChromeMobileSidebar({
  chromePromise,
  open,
  onOpenChange,
  returnFocusRef,
  balanceSlot,
}: ChromeMobileSidebarProps) {
  const { sidebar } = use(chromePromise);

  return (
    <MobileSidebar
      open={open}
      onOpenChange={onOpenChange}
      returnFocusRef={returnFocusRef}
      config={sidebar}
      balanceSlot={balanceSlot}
    />
  );
}

export function AppShell({ children, chromePromise, navSession, sidebarBalance }: AppShellProps) {
  const pathname = usePathname();
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  if (pathname === "/login") return <>{children}</>;

  const toggleSidebar = () => setSidebarExpanded((value) => !value);
  const openMobileNav = () => setMobileNavOpen(true);

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex min-h-screen w-full max-w-480">
        <Suspense
          fallback={<Sidebar expanded={sidebarExpanded} onToggle={toggleSidebar} balanceSlot={sidebarBalance} />}
        >
          <ChromeSidebar
            chromePromise={chromePromise}
            expanded={sidebarExpanded}
            onToggle={toggleSidebar}
            balanceSlot={sidebarBalance}
          />
        </Suspense>
        <div className="flex min-w-0 flex-1 flex-col">
          <Suspense
            fallback={<TopNav onOpenMenu={openMobileNav} menuButtonRef={menuButtonRef} sessionSlot={navSession} />}
          >
            <ChromeTopNav
              chromePromise={chromePromise}
              onOpenMenu={openMobileNav}
              menuButtonRef={menuButtonRef}
              sessionSlot={navSession}
            />
          </Suspense>
          {children}
        </div>
      </div>
      <Suspense
        fallback={
          <MobileSidebar
            open={mobileNavOpen}
            onOpenChange={setMobileNavOpen}
            returnFocusRef={menuButtonRef}
            balanceSlot={sidebarBalance}
          />
        }
      >
        <ChromeMobileSidebar
          chromePromise={chromePromise}
          open={mobileNavOpen}
          onOpenChange={setMobileNavOpen}
          returnFocusRef={menuButtonRef}
          balanceSlot={sidebarBalance}
        />
      </Suspense>
    </div>
  );
}
