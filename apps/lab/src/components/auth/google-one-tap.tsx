"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { Button } from "@/ui/button";
import { AUTH_COPY, GOOGLE_ONE_TAP_SCRIPT_SRC, SIGN_OUT_FAILED_EVENT } from "./constants";
import { useSessionUser } from "./hooks";
import { safeNext } from "@/lib/auth/utils";
import { SessionRetry } from "./session-retry";
import { navigate, reloadPage, startGoogleOneTap, supportsGoogleOneTap } from "./utils";
import type { GoogleWindow } from "./types";

export function GoogleOneTap() {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const pathname = usePathname();
  const { user, loading, unavailable } = useSessionUser();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  // This auth surface stays mounted even when the mobile account drawer closes.
  useEffect(() => {
    const onFailure = () => setError(AUTH_COPY.signOutFailed);
    window.addEventListener(SIGN_OUT_FAILED_EVENT, onFailure);
    return () => window.removeEventListener(SIGN_OUT_FAILED_EVENT, onFailure);
  }, []);

  useEffect(() => {
    const googleId = (window as GoogleWindow).google?.accounts?.id;
    if (!googleId) return;
    if (user) {
      googleId.cancel();
      return;
    }
    if (!ready || !clientId || loading || !supportsGoogleOneTap()) return;

    const controller = new AbortController();
    void startGoogleOneTap(googleId, clientId, controller.signal, (success) => {
      if (!success) {
        setError(AUTH_COPY.googleFailed);
        return;
      }
      // The prompt can outlive a client-side route transition.
      if (window.location.pathname === "/login") {
        navigate(safeNext(new URLSearchParams(window.location.search).get("next")));
      } else {
        reloadPage();
      }
    });
    return () => {
      controller.abort();
      googleId.cancel();
    };
  }, [clientId, loading, ready, user]);

  const retry = unavailable && pathname !== "/login" && !pathname.startsWith("/settings");
  return (
    <>
      {clientId && !loading && !user ? (
        <Script src={GOOGLE_ONE_TAP_SCRIPT_SRC} strategy="afterInteractive" onReady={() => setReady(true)} />
      ) : null}
      {retry || error ? (
        <div className="fixed inset-x-4 bottom-6 z-50 mx-auto w-fit rounded-lg bg-surface-raised shadow-floating">
          {retry ? (
            <SessionRetry />
          ) : (
            <div role="alert" className="flex items-center gap-3 p-4 text-sm">
              {error}
              <Button type="button" variant="secondary" onClick={() => setError("")}>
                {AUTH_COPY.dismiss}
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </>
  );
}
