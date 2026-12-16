"use client";

import { useEffect, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const BALANCE_EVENT = "aquile:balance";
let liveBalance: number | null = null;
let lastServerBalance: number | null = null;

if (typeof window !== "undefined") {
  window.addEventListener(BALANCE_EVENT, (event) => {
    const value = (event as CustomEvent<unknown>).detail;

    if (typeof value !== "number" || !validBalance(value) || liveBalance === value) return;

    liveBalance = value;
    emit();
  });
}

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

function snapshot(): number | null {
  return liveBalance;
}

function serverSnapshot(): null {
  return null;
}

function validBalance(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

/** Replace the live balance after a confirmed server read or a local top-up update. */
export function setLiveBalance(balance: number): void {
  if (!validBalance(balance) || liveBalance === balance) return;

  liveBalance = balance;
  emit();

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(BALANCE_EVENT, { detail: balance }));
  }
}

/** Clear the client override; tests and signed-out transitions use this. */
export function resetLiveBalance(): void {
  const hadBalance = liveBalance !== null;

  liveBalance = null;
  lastServerBalance = null;
  if (hadBalance) emit();
}

/** The current live override, for tests and event handlers that need the latest value. */
export function getLiveBalance(): number | null {
  return liveBalance;
}

/** Use the live balance once one exists, while still accepting newer server snapshots. */
export function useLiveBalance(fallback?: number): number {
  const live = useSyncExternalStore(subscribe, snapshot, serverSnapshot);

  useEffect(() => {
    if (fallback === undefined) return;
    if (liveBalance !== null && fallback === lastServerBalance) return;

    lastServerBalance = fallback;
    setLiveBalance(fallback);
  }, [fallback]);

  return live ?? fallback ?? 0;
}
