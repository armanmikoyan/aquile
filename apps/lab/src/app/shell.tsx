"use client";

import { Suspense, use, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useHydrateAtoms } from "jotai/utils";
import { usePathname } from "next/navigation";
import { usePrimaryPrefetch } from "@/hooks/use-prefetch";
import { Sidebar } from "@/components/sidebar";
import { MobileSidebar } from "@/components/sidebar/mobile-sidebar";
import { TopNav } from "@/components/nav";
import { shellChromeAtom, type AppShellChrome } from "@/components/shell/state";

export type AppShellProps = {
  children: ReactNode;
  sidebar?: AppShellChrome["sidebar"];
  menus?: AppShellChrome["navMenus"];
  chromePromise: Promise<AppShellChrome>;
  balancePromise: Promise<number>;
};

type ChromeSidebarProps = {
  chromePromise: Promise<AppShellChrome>;
  balancePromise: Promise<number>;
  expanded: boolean;
  onToggle: () => void;
};

function ChromeSidebar({ chromePromise, balancePromise, expanded, onToggle }: ChromeSidebarProps) {
  const { sidebar } = use(chromePromise);
  const balance = use(balancePromise);

  return <Sidebar expanded={expanded} onToggle={onToggle} config={sidebar} balance={balance} />;
}

type ChromeTopNavProps = {
  chromePromise: Promise<AppShellChrome>;
  onOpenMenu: () => void;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
};

function ChromeTopNav({ chromePromise, onOpenMenu, menuButtonRef }: ChromeTopNavProps) {
  const { navMenus } = use(chromePromise);

  return <TopNav onOpenMenu={onOpenMenu} menuButtonRef={menuButtonRef} menus={navMenus} />;
}

type ChromeMobileSidebarProps = {
  chromePromise: Promise<AppShellChrome>;
  balancePromise: Promise<number>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
};

function ChromeMobileSidebar({
  chromePromise,
  balancePromise,
  open,
  onOpenChange,
  returnFocusRef,
}: ChromeMobileSidebarProps) {
  const { sidebar } = use(chromePromise);
  const balance = use(balancePromise);

  return (
    <MobileSidebar
      open={open}
      onOpenChange={onOpenChange}
      returnFocusRef={returnFocusRef}
      config={sidebar}
      balance={balance}
    />
  );
}

export function AppShell({ children, sidebar, menus, chromePromise, balancePromise }: AppShellProps) {
  useHydrateAtoms([[shellChromeAtom, chromePromise]]);
  const pathname = usePathname();
  usePrimaryPrefetch(pathname);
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
        <Suspense fallback={<Sidebar config={sidebar} expanded={sidebarExpanded} onToggle={toggleSidebar} />}>
          <ChromeSidebar
            chromePromise={chromePromise}
            balancePromise={balancePromise}
            expanded={sidebarExpanded}
            onToggle={toggleSidebar}
          />
        </Suspense>
        <div className="flex min-w-0 flex-1 flex-col">
          <Suspense fallback={<TopNav menus={menus} onOpenMenu={openMobileNav} menuButtonRef={menuButtonRef} />}>
            <ChromeTopNav chromePromise={chromePromise} onOpenMenu={openMobileNav} menuButtonRef={menuButtonRef} />
          </Suspense>
          {children}
        </div>
      </div>
      <Suspense
        fallback={
          <MobileSidebar
            config={sidebar}
            open={mobileNavOpen}
            onOpenChange={setMobileNavOpen}
            returnFocusRef={menuButtonRef}
          />
        }
      >
        <ChromeMobileSidebar
          chromePromise={chromePromise}
          balancePromise={balancePromise}
          open={mobileNavOpen}
          onOpenChange={setMobileNavOpen}
          returnFocusRef={menuButtonRef}
        />
      </Suspense>
    </div>
  );
}
