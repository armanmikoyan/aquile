"use client";

import { useState } from "react";
import { Link } from "@/components/link";
import {
  CaretDownIcon,
  FrameCornersIcon,
  MicrophoneIcon,
  SlidersHorizontalIcon,
  SparkleIcon,
  SpeakerHighIcon,
  TextAaIcon,
  UserCircleIcon,
  WaveformIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useHoverIndicator } from "@/hooks/use-hover-indicator";
import { INSTANT_TRANSITION, LAYOUT_SPRING } from "@/motion/constants";
import { cn } from "cn";
import type { MenuModel, MegaMenuModelsProps } from "./types";

const VISIBLE_MODELS = 5;

const BADGE_TONE: Record<string, string> = {
  New: "bg-brand/12 text-brand",
  Top: "bg-heart/12 text-heart",
};

const VENDOR_LOGOS: Record<string, string> = {
  Google: "/brand/providers/google.png",
  ByteDance: "/brand/providers/bytedance.png",
  OpenAI: "/brand/providers/openai.png",
  "Black Forest Labs": "/brand/providers/black-forest-labs.png",
  Ideogram: "/brand/providers/ideogram.png",
  "Kling AI": "/brand/providers/kling.png",
  Alibaba: "/brand/providers/alibaba.png",
  MiniMax: "/brand/providers/minimax.png",
  xAI: "/brand/providers/xai.svg",
  Lightricks: "/brand/providers/lightricks.png",
  Recraft: "/brand/providers/recraft.png",
  Vidu: "/brand/providers/vidu.png",
  PixVerse: "/brand/providers/pixverse.png",
  "Inworld AI": "/brand/providers/inworld.png",
  "Fish Audio": "/brand/providers/fish-audio.png",
  HeyGen: "/brand/providers/heygen.png",
  Mirelo: "/brand/providers/mirelo.png",
};

const HIGHLIGHTS: Record<string, { icon: PhosphorIcon; label: string }[]> = {
  image: [
    { icon: FrameCornersIcon, label: "High-resolution output" },
    { icon: SlidersHorizontalIcon, label: "Reference control" },
    { icon: TextAaIcon, label: "Text rendering" },
  ],
  video: [
    { icon: FrameCornersIcon, label: "Up to 4K output" },
    { icon: SlidersHorizontalIcon, label: "Keyframe control" },
    { icon: SpeakerHighIcon, label: "Native audio" },
  ],
  audio: [
    { icon: MicrophoneIcon, label: "Studio voice" },
    { icon: UserCircleIcon, label: "Voice cloning" },
    { icon: WaveformIcon, label: "Sound effects" },
  ],
};

function logoFor(model: MenuModel) {
  return model.logo ?? (model.vendor ? VENDOR_LOGOS[model.vendor] : undefined);
}

function colorLogoFor(model: MenuModel) {
  const src = logoFor(model);
  const name = src
    ?.split("/")
    .pop()
    ?.replace(/\.(png|svg)$/, "");

  return name ? `/brand/providers/color/${name}.png` : undefined;
}

function ModelBadge({ label }: { label: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-1.5 py-0.5 text-[0.625rem] leading-none font-medium",
        BADGE_TONE[label],
      )}
    >
      {label}
    </span>
  );
}

function ModelMark({ model }: { model: MenuModel }) {
  const src = logoFor(model);

  if (!src) {
    return (
      <SparkleIcon
        weight="bold"
        className="size-4.5 shrink-0 text-muted-foreground transition-[color,scale] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-115 group-hover:text-brand-secondary group-focus-visible:scale-115 group-focus-visible:text-brand-secondary motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:scale-100"
      />
    );
  }

  return (
    <span className="grid size-4.5 shrink-0 place-items-center">
      <span
        aria-hidden
        className={cn(
          "block shrink-0 bg-muted-foreground transition-[background-color,scale] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:scale-115 group-hover:bg-brand-secondary group-focus-visible:scale-115 group-focus-visible:bg-brand-secondary motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:scale-100",
          "size-4.5",
        )}
        style={{
          maskImage: `url(${src})`,
          WebkitMaskImage: `url(${src})`,
          maskSize: "contain",
          WebkitMaskSize: "contain",
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
          maskPosition: "center",
          WebkitMaskPosition: "center",
        }}
      />
    </span>
  );
}

function ModelLogo({ model, className }: { model: MenuModel; className?: string }) {
  const src = colorLogoFor(model);

  if (!src) {
    return <SparkleIcon weight="bold" className={cn("size-6 text-muted-foreground", className)} />;
  }

  return (
    <span
      aria-hidden
      className={cn("block rounded-full bg-cover bg-center bg-no-repeat", className)}
      style={{ backgroundImage: `url(${src})` }}
    />
  );
}

export function MegaMenuModelCard({ model, mode }: { model: MenuModel; mode: string }) {
  const highlights = HIGHLIGHTS[mode] ?? HIGHLIGHTS.image;

  return (
    <>
      <ModelLogo model={model} className="size-12" />
      <div className="mt-3 text-lg leading-tight font-medium text-foreground">{model.name}</div>
      {model.description ? (
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{model.description}</p>
      ) : null}
      <ul className="mt-4 space-y-2">
        {highlights.map(({ icon: Icon, label }) => (
          <li key={label} className="flex items-center gap-2.5 text-[0.8125rem] text-foreground">
            <Icon weight="bold" className="size-4 shrink-0 text-muted-foreground" />
            {label}
          </li>
        ))}
      </ul>
    </>
  );
}

function ModelRow({
  model,
  mode,
  onClose,
  onShow,
  onHover,
}: {
  model: MenuModel;
  mode: string;
  onClose: () => void;
  onShow: (element: HTMLElement) => void;
  onHover: (model: MenuModel, element: HTMLElement) => void;
}) {
  const href = mode === "audio" ? "/create/audio" : `/create/${mode}?model=${model.slug}`;

  return (
    <Link
      href={href}
      onClick={onClose}
      onPointerEnter={(event) => {
        onShow(event.currentTarget);
        onHover(model, event.currentTarget);
      }}
      onFocus={(event) => {
        onShow(event.currentTarget);
        onHover(model, event.currentTarget);
      }}
      className="group relative mb-1 flex items-center gap-3 rounded-lg px-2.5 py-2"
    >
      <ModelMark model={model} />
      <span className="flex min-w-0 items-center gap-2">
        <span className="min-w-0 truncate text-[0.8125rem] font-medium text-foreground">{model.name}</span>
        {model.badge ? <ModelBadge label={model.badge} /> : null}
      </span>
    </Link>
  );
}

export function MegaMenuModels({
  mode,
  models,
  onClose,
  onModelHover,
  onHold,
  expanded: expandedProp,
  onToggle,
}: MegaMenuModelsProps) {
  const { containerRef, indicator, show, hide, handleBlur, reset } = useHoverIndicator();
  const reduceMotion = useReducedMotion();
  const move = indicator.instant ? INSTANT_TRANSITION : LAYOUT_SPRING;
  const [localExpanded, setLocalExpanded] = useState(false);
  const expanded = expandedProp ?? localExpanded;
  const toggle = onToggle ?? (() => setLocalExpanded((value) => !value));

  if (!models?.length) return null;

  const visible = models.slice(0, VISIBLE_MODELS);
  const extra = models.slice(VISIBLE_MODELS);
  const hasMore = extra.length > 0;

  function leave() {
    hide();
    onModelHover?.(null);
  }

  function hover(model: MenuModel, element: HTMLElement) {
    onModelHover?.(model, element);
  }

  return (
    <div className="relative p-4">
      <div className="mb-2 flex items-center gap-2 px-2.5 text-xs text-muted-foreground">
        <span>Models</span>
      </div>
      <div className="flex flex-col">
        <div
          ref={containerRef}
          className="relative flex flex-col overflow-hidden"
          onPointerLeave={leave}
          onBlur={(event) => {
            handleBlur(event);
            if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
              onModelHover?.(null);
            }
          }}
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
          {visible.map((model) => (
            <ModelRow key={model.slug} model={model} mode={mode} onClose={onClose} onShow={show} onHover={hover} />
          ))}
          <AnimatePresence initial={false}>
            {expanded ? (
              <motion.div
                key="extra-models"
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
                {extra.map((model) => (
                  <ModelRow
                    key={model.slug}
                    model={model}
                    mode={mode}
                    onClose={onClose}
                    onShow={show}
                    onHover={hover}
                  />
                ))}
              </motion.div>
            ) : null}
          </AnimatePresence>
          {hasMore ? (
            <button
              type="button"
              aria-expanded={expanded}
              aria-label={expanded ? "Less models" : "More models"}
              onPointerEnter={() => {
                onModelHover?.(null);
                hide();
              }}
              onFocus={() => {
                onModelHover?.(null);
                hide();
              }}
              onClick={() => {
                if (expanded) onHold?.();
                toggle();
                reset();
              }}
              className="flex items-center gap-1.5 self-start rounded-lg px-2.5 py-2 text-left text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
            >
              <span className="text-[0.8125rem] font-medium">{expanded ? "Less" : "More"}</span>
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
