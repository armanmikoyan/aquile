"use client";

import { useLiveBalance } from "@/lib/billing/balance-store";
import { useMobileSidebarDrawer } from "./hooks";
import { MobileSidebarPanel } from "./mobile-sidebar-panel";
import type { MobileSidebarProps } from "./types";

export function MobileSidebar({ open, onOpenChange, returnFocusRef, config, balance }: MobileSidebarProps) {
  const { rendered, panelRef, overlayRef } = useMobileSidebarDrawer(open, onOpenChange, returnFocusRef);
  const liveBalance = useLiveBalance(balance);

  if (!rendered) return null;

  return (
    <MobileSidebarPanel
      panelRef={panelRef}
      overlayRef={overlayRef}
      onClose={() => onOpenChange(false)}
      config={config}
      balance={liveBalance}
    />
  );
}
