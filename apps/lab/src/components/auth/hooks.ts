"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { NAVIGATION_SETTLED_EVENT, NAVIGATION_START_EVENT } from "@/components/navigation-progress/constants";
import { clearSubmissionRetries } from "@/lib/generations/submission-retries";
import { resetLiveBalance } from "@/lib/billing/balance-store";
import { loginHref } from "@/lib/auth/utils";
import {
  SESSION_FRESH_MS,
  SESSION_RETRY_DELAYS,
  SIGNED_IN_EVENT,
  SIGNED_OUT_EVENT,
  SIGN_OUT_FAILED_EVENT,
  SIGN_OUT_MIN_MS,
} from "./constants";
import type { SessionResponse, SessionState } from "./types";
import { reloadPage, replacePage } from "./utils";

const LOADING: SessionState = { user: null, loading: true };
const SIGNED_OUT: SessionState = { user: null, loading: false };

let session: SessionState = LOADING;
let checkedAt: number | null = null;
let inFlight: AbortController | null = null;
let signingOut = false;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let retryIndex = 0;
let retriesExhausted = false;
const signOutStorageKey = "aquile:sign-out";

function resetRetries() {
  clearTimeout(retryTimer);
  retryIndex = 0;
  retriesExhausted = false;
}
const listeners = new Set<() => void>();

function cancelCheck() {
  resetRetries();
  inFlight?.abort();
  inFlight = null;
}

function publish(next: SessionState) {
  if (!next.loading && ((session.user && session.user.id !== next.user?.id) || !next.user)) resetLiveBalance();
  session = next;
  for (const listener of listeners) listener();
}

let watching = false;

/**
 * Auth events update the shared session even while nothing is subscribed, so
 * a sign-in on a page without the account UI is not masked by a cached
 * signed-out state.
 */
function watchAuthEvents() {
  if (watching) return;
  watching = true;

  window.addEventListener(SIGNED_IN_EVENT, () => {
    checkedAt = null;
    cancelCheck();
    void refreshSession();
  });
  window.addEventListener(SIGNED_OUT_EVENT, () => {
    cancelCheck();
    checkedAt = Date.now();
    publish(SIGNED_OUT);
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== signOutStorageKey || !event.newValue || signingOut) return;

    clearSubmissionRetries();
    window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    reloadPage();
  });

  window.addEventListener("online", () => {
    if (listeners.size > 0 && checkedAt === null) void refreshSession();
  });
  // Another tab may have signed in or out while this one was hidden.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && listeners.size > 0) void refreshSession();
  });
}

function subscribe(listener: () => void) {
  watchAuthEvents();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) clearTimeout(retryTimer);
  };
}

const getSnapshot = () => session;
const getServerSnapshot = () => LOADING;

/** `null` means the check itself failed, so nothing is cached. */
async function fetchSession(signal: AbortSignal): Promise<SessionState | null> {
  try {
    const response = await fetch("/api/auth/session", { cache: "no-store", signal });

    if (!response.ok) return null;

    const body = (await response.json()) as SessionResponse;

    if (body.user === null) return SIGNED_OUT;
    return body.user?.id ? { user: body.user, loading: false } : null;
  } catch {
    return null;
  }
}

async function refreshSession() {
  if (inFlight || signingOut || retriesExhausted) return;
  clearTimeout(retryTimer);
  const check = new AbortController();
  inFlight = check;
  const deadline = AbortSignal.timeout(45_000);
  const next = await fetchSession(AbortSignal.any([check.signal, deadline]));
  if (check.signal.aborted) return;
  inFlight = null;

  if (!next) {
    checkedAt = null;
    // Keep a known account through outages. With no account, keep actions
    // gated until a retry can tell a guest from an authenticated visitor.
    const delay = SESSION_RETRY_DELAYS[retryIndex];
    retriesExhausted = delay === undefined;
    if (!session.user) {
      publish({ ...LOADING, unavailable: true, exhausted: retriesExhausted });
    }

    if (delay === undefined) return;

    // Count failures even if the last subscriber unmounted during the request.
    retryIndex++;
    if (listeners.size && !document.hidden && navigator.onLine !== false) {
      retryTimer = setTimeout(() => {
        if (!document.hidden) void refreshSession();
      }, delay);
    }
    return;
  }

  resetRetries();
  if (next.user && session.user?.id !== next.user.id) {
    clearSubmissionRetries(next.user.id);
  }

  // Another tab changed accounts. Discard mounted data and the Next route
  // cache before rendering the new identity against the old account's data.
  if (session.user && session.user.id !== next.user?.id) {
    window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    reloadPage();
    return;
  }

  const becameAuthenticated = session === SIGNED_OUT && next.user !== null;
  checkedAt = Date.now();
  publish(next);
  if (becameAuthenticated) reloadPage();
}

/** Resume a suspended request only after a fresh check confirms its original owner. */
export function onSessionVerified(ownerId: string, resume: () => void, requestCheck = true) {
  function verified() {
    if (session.loading || session.user?.id !== ownerId) return;
    listeners.delete(verified);
    resume();
  }

  listeners.add(verified);
  if (requestCheck) void refreshSession();
  return () => listeners.delete(verified);
}

export function retrySession() {
  if (signingOut || inFlight) return;

  resetRetries();
  if (!session.user) publish(LOADING);
  void refreshSession();
}

function isFresh() {
  return checkedAt !== null && Date.now() - checkedAt < SESSION_FRESH_MS;
}

/** Test hook: forget the shared session between cases. */
export function resetSessionCache() {
  session = LOADING;
  checkedAt = null;
  signingOut = false;
  cancelCheck();
}

function settleNavigation(): void {
  window.dispatchEvent(new Event(NAVIGATION_SETTLED_EVENT));
}

export function useSessionUser(): SessionState {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!isFresh() && !retriesExhausted) void refreshSession();
  }, []);

  return state;
}

export function useSignOut() {
  const [pending, setPending] = useState(false);

  const signOut = useCallback(async () => {
    if (signingOut) return;
    signingOut = true;
    cancelCheck();
    setPending(true);
    // Logging out is a request, not a route change, so it drives the top
    // progress bar directly instead of taking over the screen with a modal.
    const startedAt = Date.now();
    window.dispatchEvent(new Event(NAVIGATION_START_EVENT));

    try {
      const response = await fetch("/api/auth/session", { method: "DELETE" });
      // Only the Lab handler's 204 acknowledges clearing the local cookies.
      if (response.status !== 204 || response.redirected) throw new Error();
    } catch {
      signingOut = false;
      setPending(false);
      settleNavigation();
      window.dispatchEvent(new Event(SIGN_OUT_FAILED_EVENT));
      return;
    }

    clearSubmissionRetries();
    try {
      localStorage.setItem(signOutStorageKey, crypto.randomUUID());
    } catch {
      // Restricted storage falls back to the visibility check.
    }

    window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    if (/^\/settings(\/|$)/.test(window.location.pathname)) replacePage("/");
    else reloadPage();

    const remaining = SIGN_OUT_MIN_MS - (Date.now() - startedAt);
    if (remaining > 0) window.setTimeout(settleNavigation, remaining);
    else settleNavigation();
  }, []);

  return { signOut, pending };
}

function subscribeToSearch(listener: () => void) {
  const navigation = (window as Window & { navigation?: EventTarget }).navigation;
  // Next writes history during its insertion effect. Notify React after that commit.
  const onEntryChange = () => queueMicrotask(listener);
  navigation?.addEventListener("currententrychange", onEntryChange);
  window.addEventListener("popstate", listener);
  return () => {
    navigation?.removeEventListener("currententrychange", onEntryChange);
    window.removeEventListener("popstate", listener);
  };
}

export function useLoginHref(): string {
  // This hook also renders in the static shell's Suspense fallback.
  const search = useSyncExternalStore(
    subscribeToSearch,
    () => window.location.search,
    () => "",
  );
  return loginHref(usePathname(), search);
}

export function useRequireAuth(): SessionState {
  const state = useSessionUser();
  const [signedOut, setSignedOut] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const onSignedOut = () => setSignedOut(true);
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut);

    return () => window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut);
  }, []);

  useEffect(() => {
    if (state.loading || state.user || signedOut) return;
    router.replace(loginHref(pathname, window.location.search));
  }, [pathname, router, signedOut, state.loading, state.user]);

  return state;
}
