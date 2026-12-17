"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ImageIcon } from "@phosphor-icons/react/ssr";
import { useDelayedClose } from "@/hooks/use-delayed-close";
import { MEGA_MENUS, MENU_CLOSE_DELAY_MS, NAV_FEATURE_ICONS, PANEL_GUTTER, PANEL_MAX_WIDTH } from "./constants";
import { markNotificationRead } from "./actions";
import type { MegaMenu, Notification, SerializedMegaMenu } from "./types";

/** Notifications marked read on the spot, while the engine records it in the background. */
export function useNotifications(initial: Notification[]) {
  const [notifications, setNotifications] = useState(initial);

  function markRead(id: string) {
    const readAt = new Date().toISOString();
    setNotifications((current) => current.map((item) => (item.id === id && !item.readAt ? { ...item, readAt } : item)));
    void markNotificationRead(id).catch(() => undefined);
  }

  return { notifications, unread: notifications.filter((item) => item.readAt === null), markRead };
}

export function hydrateMegaMenus(menus?: SerializedMegaMenu[]): MegaMenu[] {
  if (!menus?.length) return MEGA_MENUS;

  return menus.map((menu) => ({
    ...menu,
    models: menu.models ?? [],
    features: menu.features.map((feature) => ({
      name: feature.name,
      description: feature.description,
      href: feature.href,
      icon: NAV_FEATURE_ICONS[feature.icon] ?? ImageIcon,
    })),
  }));
}

export function useMegaMenu(firstKey = MEGA_MENUS[0].key) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [panelLeft, setPanelLeft] = useState(PANEL_GUTTER);
  const [panelWidth, setPanelWidth] = useState(PANEL_MAX_WIDTH);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const holdBandRef = useRef(false);
  const close = useCallback(() => {
    holdBandRef.current = false;
    setOpenMenu(null);
  }, []);
  const { schedule, cancel } = useDelayedClose(close, MENU_CLOSE_DELAY_MS);
  const cancelClose = cancel;
  const scheduleClose = schedule;

  const inPanelBand = useCallback(
    (clientX: number) => {
      const anchor = itemRefs.current[firstKey];
      const headerLeft = anchor?.closest("header")?.getBoundingClientRect().left ?? 0;
      return clientX >= headerLeft + panelLeft - 4 && clientX <= headerLeft + panelLeft + panelWidth + 4;
    },
    [firstKey, panelLeft, panelWidth],
  );

  const leave = useCallback(
    (clientX: number) => {
      if (holdBandRef.current && inPanelBand(clientX)) {
        cancel();
        return;
      }
      schedule();
    },
    [inPanelBand, cancel, schedule],
  );

  useEffect(() => {
    if (!openMenu) return;

    function handlePointerMove(event: PointerEvent) {
      if (!holdBandRef.current) return;
      if (inPanelBand(event.clientX)) {
        cancel();
      } else {
        schedule();
      }
    }

    window.addEventListener("pointermove", handlePointerMove);
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, [openMenu, inPanelBand, cancel, schedule]);

  const hold = useCallback(() => {
    holdBandRef.current = true;
    cancel();
  }, [cancel]);

  const open = useCallback(
    (key: string) => {
      holdBandRef.current = false;
      cancel();

      const anchor = itemRefs.current[firstKey];
      const header = anchor?.closest("header");
      if (anchor && header) {
        const headerWidth = header.getBoundingClientRect().width;
        const width = Math.max(0, Math.min(PANEL_MAX_WIDTH, headerWidth - PANEL_GUTTER * 2));
        const offset = anchor.getBoundingClientRect().left - header.getBoundingClientRect().left;
        const maxLeft = Math.max(PANEL_GUTTER, headerWidth - width - PANEL_GUTTER);
        setPanelWidth(width);
        setPanelLeft(Math.min(Math.max(PANEL_GUTTER, offset), maxLeft));
      }

      setOpenMenu(key);
    },
    [cancel, firstKey],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [close]);

  const registerTrigger = useCallback(
    (key: string) => (node: HTMLDivElement | null) => {
      itemRefs.current[key] = node;
    },
    [],
  );

  return {
    openMenu,
    panelLeft,
    panelWidth,
    open,
    close,
    scheduleClose,
    cancelClose,
    leave,
    hold,
    registerTrigger,
  };
}
