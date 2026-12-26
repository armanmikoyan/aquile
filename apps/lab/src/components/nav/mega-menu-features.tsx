"use client";

import { useState } from "react";
import { Link } from "@/components/link";
import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "cn";
import { useHoverIndicator } from "@/hooks/use-hover-indicator";
import { INSTANT_TRANSITION, LAYOUT_SPRING } from "@/motion/constants";
import type { MenuFeature, MegaMenuFeaturesProps } from "./types";

const VISIBLE_FEATURES = 5;

function FeatureRow({
  feature,
  onClose,
  onShow,
}: {
  feature: MenuFeature;
  onClose: () => void;
  onShow: (element: HTMLElement) => void;
}) {
  const Icon = feature.icon;

  return (
    <Link
      href={feature.href}
      onClick={onClose}
      onPointerEnter={(event) => onShow(event.currentTarget)}
      onFocus={(event) => onShow(event.currentTarget)}
      className="group relative mb-1 after:absolute after:inset-x-0 after:-inset-y-0.5 flex items-center gap-3 rounded-lg px-2.5 py-2"
    >
      <Icon
        weight="bold"
        className="size-4.5 shrink-0 text-muted-foreground transition-[color,scale] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-115 group-hover:text-brand-secondary group-focus-visible:scale-115 group-focus-visible:text-brand-secondary motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:scale-100"
        strokeWidth={1.8}
      />
      <span className="min-w-0 truncate text-xs font-medium text-foreground">{feature.name}</span>
    </Link>
  );
}

export function MegaMenuFeatures({
  features,
  onClose,
  expanded: expandedProp,
  onToggle,
  onHold,
}: MegaMenuFeaturesProps) {
  const { containerRef, indicator, show, hide, handleBlur, reset } = useHoverIndicator();
  const reduceMotion = useReducedMotion();
  const move = indicator.instant ? INSTANT_TRANSITION : LAYOUT_SPRING;
  const [localExpanded, setLocalExpanded] = useState(false);
  const expanded = expandedProp ?? localExpanded;
  const toggle = onToggle ?? (() => setLocalExpanded((value) => !value));

  const visible = features.slice(0, VISIBLE_FEATURES);
  const extra = features.slice(VISIBLE_FEATURES);
  const hasMore = extra.length > 0;

  return (
    <div className="p-4">
      <div className="mb-2 px-2.5 text-xs text-muted-foreground">Features</div>
      <div className="flex flex-col">
        <div
          ref={containerRef}
          className="relative flex flex-col overflow-hidden"
          onPointerLeave={hide}
          onBlur={handleBlur}
        >
          <motion.span
            aria-hidden
            initial={false}
            animate={{
              x: indicator.x,
              y: indicator.y,
              width: indicator.width,
              height: indicator.height,
              opacity: indicator.visible ? 1 : 0,
            }}
            transition={
              reduceMotion
                ? INSTANT_TRANSITION
                : { x: move, y: move, width: move, height: move, opacity: { duration: 0.2 } }
            }
            className="pointer-events-none absolute top-0 left-0 rounded-lg bg-foreground/6"
          />
          {visible.map((feature) => (
            <FeatureRow key={feature.name} feature={feature} onClose={onClose} onShow={show} />
          ))}
          <AnimatePresence initial={false}>
            {expanded ? (
              <motion.div
                key="extra-features"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={
                  reduceMotion
                    ? INSTANT_TRANSITION
                    : {
                        height: { duration: 0.28, ease: [0.32, 0.72, 0, 1] },
                        opacity: { duration: 0.18 },
                      }
                }
                className="flex flex-col overflow-hidden"
              >
                {extra.map((feature) => (
                  <FeatureRow key={feature.name} feature={feature} onClose={onClose} onShow={show} />
                ))}
              </motion.div>
            ) : null}
          </AnimatePresence>
          {hasMore ? (
            <button
              type="button"
              aria-expanded={expanded}
              aria-label={expanded ? "Less features" : "More features"}
              onPointerEnter={hide}
              onFocus={hide}
              onClick={() => {
                if (expanded) onHold?.();
                toggle();
                reset();
              }}
              className="flex items-center gap-1.5 self-start rounded-lg px-2.5 py-2 text-left text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
            >
              <span className="text-xs font-medium">{expanded ? "Less" : "More"}</span>
              <CaretDownIcon
                weight="bold"
                className={cn(
                  "size-3.5 transition-transform duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
                  expanded && "rotate-180",
                )}
              />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
