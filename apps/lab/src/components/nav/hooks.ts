"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ImageIcon } from "@phosphor-icons/react/ssr";
import { useDelayedClose } from "@/hooks/use-delayed-close";
import { MEGA_MENUS, MENU_CLOSE_DELAY_MS, NAV_FEATURE_ICONS, PANEL_GUTTER, PANEL_MAX_WIDTH } from "./constants";
import type { MegaMenu, SerializedMegaMenu } from "./types";

export function hydrateMegaMenus(menus?: SerializedMegaMenu[]): MegaMenu[] {
  if (!menus?.length) return MEGA_MENUS;

  return menus.map((menu) => ({
    ...menu,
    models: menu.models ?? [],
    features: menu.features.map((feature) => ({
      ...feature,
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

  const positionPanel = useCallback(() => {
    const nav = itemRefs.current[firstKey]?.closest("nav");
    const header = nav?.closest("header");
    if (!nav || !header) return;

    const bounds = header.getBoundingClientRect();
    const links = nav.getBoundingClientRect();
    const center = links.left + links.width / 2 - bounds.left;
    const width = Math.max(0, Math.min(PANEL_MAX_WIDTH, bounds.width - PANEL_GUTTER * 2));
    const maxLeft = bounds.width - width - PANEL_GUTTER;
    setPanelWidth(width);
    setPanelLeft(Math.max(PANEL_GUTTER, Math.min(center - width / 2, maxLeft)));
  }, [firstKey]);

  const open = useCallback(
    (key: string) => {
      holdBandRef.current = false;
      cancel();
      positionPanel();
      setOpenMenu(key);
    },
    [cancel, positionPanel],
  );

  useEffect(() => {
    const header = itemRefs.current[firstKey]?.closest("header");
    if (!openMenu || !header || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (itemRefs.current[firstKey]?.getClientRects().length) positionPanel();
      else close();
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, [close, firstKey, openMenu, positionPanel]);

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
