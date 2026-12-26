"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { MovingTabIndicatorRect } from "./types";

const ACTIVE_SELECTOR = '[data-state="active"], [aria-pressed="true"]';

export function useMovingTabIndicator(activeKey: string | null) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<MovingTabIndicatorRect | null>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || activeKey === null) {
      setRect(null);
      return;
    }

    const measure = () => {
      const target = container.querySelector<HTMLElement>(ACTIVE_SELECTOR);
      if (!target) return;

      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const next = { x: targetRect.left - containerRect.left + container.scrollLeft, width: targetRect.width };

      setRect((current) => (current && current.x === next.x && current.width === next.width ? current : next));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [activeKey]);

  return { containerRef, rect };
}
