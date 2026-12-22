"use client";

import { motion } from "motion/react";
import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

type Burst = {
  id: number;
  x: number;
  y: number;
};

const BURST_LIFETIME_MS = 950;
const PARTICLE_COUNT = 8;

const PARTICLES = Array.from({ length: PARTICLE_COUNT }, (_, index) => {
  const angle = (index / PARTICLE_COUNT) * Math.PI * 2;
  const distance = index % 2 === 0 ? 20 : 28;

  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    delay: index * 0.008,
    color: index % 2 === 0 ? "bg-heart" : "bg-heart/70",
  };
});

const EMPTY: Burst[] = [];
const listeners = new Set<() => void>();
let bursts: Burst[] = EMPTY;
let nextId = 0;

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

function snapshot(): Burst[] {
  return bursts;
}

function serverSnapshot(): Burst[] {
  return EMPTY;
}

function mounted(): boolean {
  return true;
}

function serverMounted(): boolean {
  return false;
}

function noopSubscribe(): () => void {
  return () => {};
}

/** Pop a red particle burst at the centre of the heart, above every card and clip. */
export function fireLikeBurst(rect: DOMRect): void {
  const id = nextId++;
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;

  bursts = [...bursts, { id, x, y }];
  emit();

  window.setTimeout(() => {
    bursts = bursts.filter((burst) => burst.id !== id);
    emit();
  }, BURST_LIFETIME_MS);
}

/** Clear pending bursts; tests use this between renders. */
export function resetLikeBursts(): void {
  bursts = EMPTY;
  emit();
}

/** One fixed layer for every like burst, so route refreshes and remounts cannot cut it short. */
export function LikeBurstLayer() {
  const ready = useSyncExternalStore(noopSubscribe, mounted, serverMounted);
  const active = useSyncExternalStore(subscribe, snapshot, serverSnapshot);

  if (!ready) return null;

  return createPortal(
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999]">
      {active.map((burst) => (
        <span key={burst.id} className="absolute size-2.5" style={{ left: burst.x - 5, top: burst.y - 5 }}>
          {PARTICLES.map((particle, index) => (
            <motion.span
              key={index}
              className={`absolute size-2 rounded-full ${particle.color} shadow-[0_0_8px_var(--color-heart)]`}
              initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              animate={{ opacity: 0, x: particle.x, y: particle.y, scale: 0.25 }}
              transition={{ duration: 0.7, ease: "easeOut", delay: particle.delay }}
            />
          ))}
        </span>
      ))}
    </div>,
    document.body,
  );
}
