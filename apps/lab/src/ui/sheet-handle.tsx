"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { XIcon } from "@phosphor-icons/react/ssr";
import { cn } from "cn";
import { useMobile } from "@/hooks/use-mobile";

type SheetHandleProps = ComponentProps<"button"> & {
  showClose?: boolean;
  slide?: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
};

export function SheetHandle({
  className,
  slide,
  expanded,
  onExpandedChange,
  showClose = !onExpandedChange,
  ...props
}: SheetHandleProps) {
  const mobile = useMobile();
  const ref = useRef<HTMLButtonElement>(null);

  // Bind before paint: the browser decides whether a touch can be cancelled
  // at touchstart, even if the first move comes after effects have run.
  useLayoutEffect(() => {
    const handle = ref.current;
    const panel = handle?.parentElement;
    if (!mobile || !handle || !panel) return;
    const root = panel.closest<HTMLElement>("[data-sheet-root]") ?? panel;
    return bindSheetDrag({ root, panel, handle, slide, expanded, onExpandedChange });
  }, [mobile, slide, expanded, onExpandedChange]);

  return (
    <button
      type="button"
      data-sheet-handle=""
      aria-label="Dismiss sheet"
      aria-expanded={expanded}
      className={cn(
        "sticky top-0 z-10 flex h-14 w-full shrink-0 touch-none select-none items-center justify-center bg-inherit lg:hidden",
        className,
      )}
      {...props}
      ref={ref}
      onClick={onExpandedChange ? () => onExpandedChange(!expanded) : props.onClick}
    >
      <span className="h-1 w-14 rounded-full bg-muted-foreground/60" />
      {showClose && (
        <XIcon
          weight="regular"
          aria-hidden
          className="absolute right-4 size-10 rounded-lg p-2.5 text-foreground transition-colors hover:bg-surface-hover"
        />
      )}
    </button>
  );
}

type SheetDragOptions = Pick<SheetHandleProps, "slide" | "expanded" | "onExpandedChange"> & {
  root: HTMLElement;
  panel: HTMLElement;
  handle: HTMLButtonElement;
};

function canScroll(target: Element, root: HTMLElement, dy: number) {
  for (let node: Element | null = target; node; node = node.parentElement) {
    if (node.scrollHeight > node.clientHeight && /^(auto|scroll)$/.test(getComputedStyle(node).overflowY)) {
      if (dy > 0 ? node.scrollTop > 0 : node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true;
    }
    if (node === root) break;
  }
  return false;
}

function passedThreshold(pixels: number, speed: number) {
  return pixels >= 40 || (pixels >= 24 && speed > 0.6);
}

function bindSheetDrag({ root, panel, handle, slide, expanded, onExpandedChange }: SheetDragOptions) {
  let start: { x: number; y: number; target: Element } | undefined;
  let dragging = false;
  let travel = 0;
  let origin = 0;
  let distance = 0;
  let lastY = 0;
  let lastTime = 0;
  let velocity = 0;
  let settling: Animation | undefined;

  function begin(target: EventTarget | null, x: number, y: number, time: number) {
    if (!(target instanceof Element)) return;
    if (
      target.closest('input, select, [contenteditable], [role="slider"], [data-sheet-drag-ignore]') ||
      (target.closest("textarea") && (!slide || target === document.activeElement))
    ) {
      return;
    }
    if (getComputedStyle(handle).display === "none") return;
    start = { x, y, target };
    lastY = y;
    lastTime = time;
    velocity = 0;
  }

  function move(x: number, y: number, time: number) {
    if (!start) return;
    const dy = y - start.y;
    if (!dragging) {
      if (Math.max(Math.abs(dy), Math.abs(x - start.x)) < 5) return;
      handle.dataset.suppressClick = "";
      // Decide once per gesture. A list that reaches its edge mid-scroll
      // must not suddenly hand the remaining movement to the sheet.
      if (
        Math.abs(x - start.x) > Math.abs(dy) ||
        (!onExpandedChange && dy < 0 && !settling) ||
        (slide && expanded === false && dy > 0) ||
        (slide && expanded && dy < 0) ||
        ((slide || expanded !== false) && !handle.contains(start.target) && canScroll(start.target, root, dy))
      ) {
        start = undefined;
        return;
      }
      if (slide && onExpandedChange) {
        const bounds = panel.getBoundingClientRect();
        travel = bounds.height - handle.getBoundingClientRect().height;
        origin = bounds.bottom - panel.parentElement!.getBoundingClientRect().bottom;
      } else if (onExpandedChange) {
        origin = panel.getBoundingClientRect().height;
      } else {
        // Pick up an entering or returning sheet at its current position.
        origin = parseFloat(getComputedStyle(panel).translate.split(" ")[1]) || 0;
        settling?.cancel();
        settling = undefined;
        for (const animation of panel.getAnimations?.() ?? []) {
          if ("animationName" in animation && animation.animationName === "sheet-enter") animation.cancel();
        }
      }
      dragging = true;
      panel.setAttribute("data-dragging", "");
    }
    velocity = (y - lastY) / Math.max(1, time - lastTime);
    lastY = y;
    lastTime = time;
    if (onExpandedChange && !slide) {
      panel.style.height = `${Math.max(0, origin - dy)}px`;
    } else {
      distance = Math.max(0, origin + dy);
      if (slide) distance = Math.min(distance, travel);
      panel.style.translate = `0 ${distance}px`;
    }
  }

  function settle(dismiss: boolean) {
    const from = panel.style.translate;
    panel.style.removeProperty("translate");
    if (!distance || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (dismiss) handle.click();
      return;
    }
    const target = dismiss ? Math.max(panel.offsetHeight, distance) : 0;
    settling = panel.animate([{ translate: from }, { translate: `0 ${target}px` }], {
      duration: 180,
      easing: "ease-out",
      fill: "forwards",
    });
    settling.onfinish = () => {
      // Keep the sheet offscreen until its original close action unmounts it.
      if (dismiss) handle.click();
      else settling?.cancel();
      settling = undefined;
    };
  }

  function finish(time: number, cancelled: boolean) {
    start = undefined;
    if (!dragging) return;
    dragging = false;
    const speed = time - lastTime < 100 ? velocity : 0;
    panel.removeAttribute("data-dragging");
    if (slide && onExpandedChange) {
      const moved = expanded ? distance : travel - distance;
      if (!cancelled && passedThreshold(moved, expanded ? speed : -speed)) onExpandedChange(!expanded);
      panel.style.removeProperty("translate");
    } else if (onExpandedChange) {
      const current = panel.getBoundingClientRect().height;
      const style = getComputedStyle(panel);
      const midpoint = (parseFloat(style.minHeight) + parseFloat(style.maxHeight)) / 2;
      if (!cancelled) onExpandedChange(current - speed * 160 > midpoint);
      panel.style.removeProperty("height");
    } else {
      settle(!cancelled && passedThreshold(distance, speed));
    }
  }

  function touch(event: TouchEvent) {
    const point = event.touches[0];
    if (event.type === "touchstart") {
      if (event.touches.length !== 1) return finish(event.timeStamp, true);
      begin(event.target, point.clientX, point.clientY, event.timeStamp);
    } else if (event.type === "touchmove") {
      // Early touches can be non-cancelable before the compositor updates
      // its hit regions. Still track a pull when no list can consume it.
      move(point.clientX, point.clientY, event.timeStamp);
      if (dragging && event.cancelable) event.preventDefault();
    } else {
      if (dragging && event.cancelable) event.preventDefault();
      finish(event.timeStamp, event.type === "touchcancel");
    }
  }

  // Capture only after a drag starts so a simple press still activates the original control.
  function pointer(event: PointerEvent) {
    if (event.type === "pointerdown") delete handle.dataset.suppressClick;
    if (event.pointerType === "touch" || !event.isPrimary) return;
    if (event.type === "pointerdown") {
      if (event.button !== 0 || (!slide && !handle.contains(event.target as Node))) return;
      begin(event.target, event.clientX, event.clientY, event.timeStamp);
      if (start && handle.contains(start.target)) handle.setPointerCapture(event.pointerId);
    } else if (event.type === "pointermove") {
      const started = dragging;
      move(event.clientX, event.clientY, event.timeStamp);
      if (!started && dragging && !handle.hasPointerCapture(event.pointerId)) handle.setPointerCapture(event.pointerId);
    } else {
      finish(event.timeStamp, event.type !== "pointerup");
    }
  }

  function blockDragClick(event: MouseEvent) {
    if (handle.dataset.suppressClick === undefined || !event.detail) return;
    event.preventDefault();
    event.stopPropagation();
  }

  const controller = new AbortController();
  const { signal } = controller;
  root.addEventListener("click", blockDragClick, { capture: true, signal });
  root.addEventListener("touchstart", touch, { passive: true, signal });
  root.addEventListener("touchmove", touch, { passive: false, signal });
  root.addEventListener("touchend", touch, { signal });
  root.addEventListener("touchcancel", touch, { signal });
  root.addEventListener("pointerdown", pointer, { capture: true, signal });
  root.addEventListener("pointermove", pointer, { signal });
  root.addEventListener("pointerup", pointer, { signal });
  root.addEventListener("pointercancel", pointer, { signal });
  handle.addEventListener("lostpointercapture", pointer, { signal });

  return () => {
    controller.abort();
    settling?.cancel();
    panel.removeAttribute("data-dragging");
    panel.style.removeProperty(onExpandedChange && !slide ? "height" : "translate");
  };
}
