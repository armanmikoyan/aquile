"use client";

import { useEffect, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let sessionRevision = 0;
let readRevision = 0;
let liveBalance: number | null = null;
let lastServerBalance: number | null = null;

export function balanceSession() {
  return sessionRevision;
}

export function beginBalanceRead() {
  const request = ++readRevision;
  return (value: number) => {
    if (request === readRevision) setLiveBalance(value);
  };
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
  return Number.isFinite(value);
}

/** Replace the live balance after a confirmed server read or a local top-up update. */
export function setLiveBalance(balance: number): void {
  if (!validBalance(balance)) return;
  readRevision++;
  if (liveBalance === balance) return;

  liveBalance = balance;
  emit();
}

/** Clear the client override; tests and signed-out transitions use this. */
export function resetLiveBalance(): void {
  sessionRevision++;
  readRevision++;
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
export function useLiveBalance(fallback?: number): number | undefined {
  const live = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const server = fallback !== undefined && validBalance(fallback) ? fallback : undefined;

  useEffect(() => {
    if (server === undefined) return;
    if (liveBalance !== null && server === lastServerBalance) return;

    lastServerBalance = server;
    setLiveBalance(server);
  }, [server]);

  return live ?? server;
}
