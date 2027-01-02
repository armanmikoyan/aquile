"use client";

import { Link } from "@/components/link";
import { clients, ClientLogo } from "@/components/mcp/clients";
import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "cn";
import { INSTANT_TRANSITION } from "@/motion/constants";
import { Skeleton } from "@/ui/skeleton";
import { MegaMenuAudioPreviews } from "./mega-menu-audio-previews";
import { MegaMenuFeatures } from "./mega-menu-features";
import { MegaMenuModelCard, MegaMenuModels } from "./mega-menu-models";
import { MegaMenuPreviews } from "./mega-menu-previews";
import type { MegaMenu, MegaMenuPanelProps, MenuModel } from "./types";

const CARD_HEIGHT = 264;

type HoveredModel = {
  menu: string;
  model: MenuModel;
  top: number;
};

function MenuRowsSkeleton({ title }: { title: string }) {
  return (
    <div className="p-4">
      <div className="mb-2 px-2.5 text-xs text-muted-foreground">{title}</div>
      {["w-28", "w-32", "w-24", "w-36", "w-20"].map((width) => (
        <div key={width} className="mb-1 flex h-9 items-center gap-3 px-2.5">
          <Skeleton className="size-4.5 rounded" />
          <Skeleton className={cn("h-3 rounded", width)} />
        </div>
      ))}
    </div>
  );
}

function MegaMenuContent({
  menu,
  active,
  onClose,
  onModelHover,
  onHold,
}: {
  menu: MegaMenu;
  active: boolean;
  onClose: () => void;
  onModelHover: (model: MenuModel | null, element?: HTMLElement | null) => void;
  onHold: () => void;
}) {
  return (
    <>
      {menu.pending && !menu.features.length ? (
        <div className={cn("grid gap-3 p-2", menu.key === "audio" ? "grid-cols-2" : "grid-cols-3")}>
          {(menu.key === "audio" ? [0, 1] : [0, 1, 2]).map((slot) => (
            <div key={slot} className="flex flex-col">
              <Skeleton className="mega-preview-media rounded-2xl" />
              <Skeleton className="mx-auto mt-4 mb-1 h-3 w-2/3 rounded" />
            </div>
          ))}
        </div>
      ) : menu.key === "audio" ? (
        <MegaMenuAudioPreviews features={menu.features} onClose={onClose} />
      ) : (
        <MegaMenuPreviews previews={menu.previews} features={menu.features} active={active} onClose={onClose} />
      )}
      <div className="mx-4 h-px bg-border" />
      <div className="grid grid-cols-2">
        {menu.pending && !menu.features.length ? (
          <MenuRowsSkeleton title="Features" />
        ) : (
          <MegaMenuFeatures features={menu.features} onClose={onClose} onHold={onHold} />
        )}
        {menu.pending && !menu.models.length ? (
          <MenuRowsSkeleton title="Models" />
        ) : (
          <MegaMenuModels
            mode={menu.key}
            models={menu.models}
            onClose={onClose}
            onModelHover={onModelHover}
            onHold={onHold}
          />
        )}
      </div>
      <Link
        href="/mcp"
        onClick={onClose}
        className="mx-2 mb-2 flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-surface-hover focus-visible:bg-surface-hover"
      >
        <span className="card-title">MCP</span>
        <span className="description-text">Connect an assistant</span>
        <span className="ml-auto flex gap-2">
          {clients.map((c) => (
            <ClientLogo key={c.id} id={c.id} />
          ))}
        </span>
        <ArrowUpRightIcon className="size-4 text-muted-foreground" />
      </Link>
    </>
  );
}

/* Only the active menu contributes to the scrollable height. */
export function MegaMenuPanel({ menus, menu, onClose, left, width, onHold }: MegaMenuPanelProps) {
  const reduceMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const scrollFrameRef = useRef<number | null>(null);
  const [hovered, setHovered] = useState<HoveredModel | null>(null);
  const activeHovered = hovered?.menu === menu.key ? hovered : null;

  useEffect(() => {
    return () => {
      if (scrollFrameRef.current !== null) cancelAnimationFrame(scrollFrameRef.current);
    };
  }, []);

  useLayoutEffect(() => {
    if (scrollFrameRef.current !== null) cancelAnimationFrame(scrollFrameRef.current);
    scrollFrameRef.current = null;
    if (panelRef.current) panelRef.current.scrollTop = 0;
  }, [menu.key]);

  function handleLess() {
    onHold();
    const panel = panelRef.current;
    if (!panel || panel.scrollTop === 0) return;

    if (scrollFrameRef.current !== null) cancelAnimationFrame(scrollFrameRef.current);

    if (reduceMotion) {
      panel.scrollTop = 0;
      return;
    }

    const node = panel;
    const start = node.scrollTop;
    const startedAt = performance.now();
    const duration = 280;

    function step(now: number) {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - (1 - progress) ** 3;
      const max = node.scrollHeight - node.clientHeight;
      node.scrollTop = Math.max(0, Math.min(start * (1 - eased), max));

      scrollFrameRef.current = progress < 1 ? requestAnimationFrame(step) : null;
    }

    scrollFrameRef.current = requestAnimationFrame(step);
  }

  function handleModelHover(model: MenuModel | null, element?: HTMLElement | null) {
    if (!model || !element || !wrapperRef.current || !panelRef.current) {
      setHovered(null);
      return;
    }

    const wrapper = wrapperRef.current.getBoundingClientRect();
    const panel = panelRef.current.getBoundingClientRect();
    const row = element.getBoundingClientRect();
    const rowCenter = row.top - wrapper.top + row.height / 2;
    const minTop = panel.top - wrapper.top + 8;
    const maxTop = panel.bottom - wrapper.top - CARD_HEIGHT - 8;
    const top = Math.min(Math.max(rowCenter - CARD_HEIGHT / 2, minTop), Math.max(minTop, maxTop));

    setHovered({ menu: menu.key, model, top });
  }

  return (
    <div ref={wrapperRef} className="absolute top-12 z-50 pt-1" style={{ left, width }}>
      <div
        ref={panelRef}
        className="menu-enter relative grid grid-cols-1 max-h-[calc(100dvh-4.5rem)] bg-surface-raised shadow-floating overflow-x-hidden overflow-y-auto overscroll-contain rounded-3xl border border-transparent [scrollbar-gutter:stable]"
      >
        {menus.map((item) => {
          const active = item.key === menu.key;

          return (
            <div
              key={item.key}
              aria-hidden={!active}
              aria-busy={item.pending}
              inert={!active}
              className={cn(
                "mega-layer @container col-start-1 row-start-1 min-w-0",
                item.key === "audio" && "mega-audio",
                active ? "relative opacity-100" : "pointer-events-none absolute inset-0 overflow-hidden opacity-0",
              )}
            >
              <MegaMenuContent
                menu={item}
                active={active}
                onClose={onClose}
                onModelHover={handleModelHover}
                onHold={handleLess}
              />
            </div>
          );
        })}
      </div>
      <AnimatePresence initial={false}>
        {activeHovered ? (
          <motion.aside
            key="model-info"
            initial={{ opacity: 0, x: 6, scale: 0.98, top: activeHovered.top }}
            animate={{ opacity: 1, x: 0, scale: 1, top: activeHovered.top }}
            exit={{ opacity: 0, x: 4, scale: 0.98 }}
            transition={reduceMotion ? INSTANT_TRANSITION : { duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
            style={{ height: CARD_HEIGHT }}
            className="pointer-events-none absolute left-full z-20 ml-1 w-[17rem] bg-surface-raised shadow-floating overflow-hidden rounded-2xl p-4"
          >
            <MegaMenuModelCard model={activeHovered.model} mode={menu.key} />
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
