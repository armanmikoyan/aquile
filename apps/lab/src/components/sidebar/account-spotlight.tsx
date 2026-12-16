"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "motion/react";
import { ACCOUNT_REWARD_LIFETIME_MS } from "./constants";

type Reward = {
  id: string;
  x: number;
  y: number;
};

const PARTICLE_COUNT = 12;
const PARTICLE_REPEATS = 5;
const PARTICLE_DURATION = 1.1;
const PARTICLE_REPEAT_DELAY = 1;
const PARTICLES = Array.from({ length: PARTICLE_COUNT }, (_, index) => {
  const angle = (index / PARTICLE_COUNT) * Math.PI * 2 + 0.18;
  const distance = index % 2 === 0 ? 50 : 68;

  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    size: index % 3 === 0 ? 7 : 5,
    delay: (index % 4) * 0.04,
  };
});

const EMPTY: Reward[] = [];
const REWARD_EVENT = "aquile:balance-reward";
const listeners = new Set<() => void>();
let rewards: Reward[] = EMPTY;
let nextId = 0;

if (typeof window !== "undefined") {
  window.addEventListener(REWARD_EVENT, (event) => {
    const reward = (event as CustomEvent<Reward>).detail;

    if (!reward || rewards.some((active) => active.id === reward.id)) return;

    rewards = [...rewards, reward];
    emit();

    window.setTimeout(() => dismissReward(reward.id), ACCOUNT_REWARD_LIFETIME_MS);
  });
}

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

function snapshot(): Reward[] {
  return rewards;
}

function serverSnapshot(): Reward[] {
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

function visibleAccount(): { element: HTMLElement; rect: DOMRect } | null {
  const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-account-avatar]"));

  for (const element of elements) {
    const rect = element.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return { element, rect };
  }

  return null;
}

function dismissReward(id: string): void {
  rewards = rewards.filter((reward) => reward.id !== id);
  emit();
}

/** Burst particles from the sidebar account after a successful top-up. */
export function fireBalanceReward(): void {
  if (typeof window === "undefined") return;

  const account = visibleAccount();
  if (!account) return;

  const rect = account.rect;
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const reward: Reward = { id: `${Date.now()}-${nextId++}`, x, y };

  window.dispatchEvent(new CustomEvent(REWARD_EVENT, { detail: reward }));
}

/** Clear pending rewards; tests use this between renders. */
export function resetBalanceRewards(): void {
  rewards = EMPTY;
  emit();
}

function RewardBurst({ reward, reduceMotion }: { reward: Reward; reduceMotion: boolean }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-[9999]">
      <div className="absolute" style={{ left: reward.x, top: reward.y }}>
        {PARTICLES.map((particle, index) => (
          <motion.span
            key={index}
            data-reward-particle
            aria-hidden="true"
            className="absolute rounded-full bg-success"
            style={{
              width: particle.size,
              height: particle.size,
              marginLeft: -particle.size / 2,
              marginTop: -particle.size / 2,
            }}
            initial={
              reduceMotion ? { x: particle.x, y: particle.y, opacity: 0.7 } : { x: 0, y: 0, scale: 0, opacity: 0 }
            }
            animate={
              reduceMotion
                ? undefined
                : { x: [0, particle.x], y: [0, particle.y], scale: [0, 1, 0.4], opacity: [0, 1, 0] }
            }
            transition={
              reduceMotion
                ? undefined
                : {
                    duration: PARTICLE_DURATION,
                    delay: particle.delay,
                    ease: "easeOut",
                    repeat: PARTICLE_REPEATS - 1,
                    repeatDelay: PARTICLE_REPEAT_DELAY,
                  }
            }
          />
        ))}
      </div>
    </div>
  );
}

/** One fixed layer for every top-up reward, so closing the modal cannot cut it short. */
export function AccountSpotlightLayer() {
  const reduceMotion = useReducedMotion() ?? false;
  const ready = useSyncExternalStore(noopSubscribe, mounted, serverMounted);
  const active = useSyncExternalStore(subscribe, snapshot, serverSnapshot);

  if (!ready) return null;

  return createPortal(
    <>
      {active.map((reward) => (
        <RewardBurst key={reward.id} reward={reward} reduceMotion={reduceMotion} />
      ))}
    </>,
    document.body,
  );
}
