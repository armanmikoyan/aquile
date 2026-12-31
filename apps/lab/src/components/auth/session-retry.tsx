"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Skeleton } from "@/ui/skeleton";

import { Button } from "@/ui/button";
import { SESSION_RETRY_DELAYS } from "./constants";
import { reloadPage } from "./utils";

export function SessionPending({ exhausted = false }: { exhausted?: boolean }) {
  if (exhausted) {
    return (
      <div className="flex justify-center p-6">
        <Button type="button" onClick={reloadPage}>
          Try again
        </Button>
      </div>
    );
  }
  return (
    <div role="status" aria-label="Checking session">
      <Skeleton className="mx-auto my-6 h-5 w-32" />
    </div>
  );
}

// Login checks the session on the server. Refresh only that route until it resolves.
export function SessionRetry() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [attempt, setAttempt] = useState(0);
  const delay = SESSION_RETRY_DELAYS[attempt];

  useEffect(() => {
    if (pending || delay === undefined) return;
    function retry() {
      if (document.hidden || navigator.onLine === false) return;
      clearTimeout(timer);
      setAttempt((value) => value + 1);
      startTransition(() => router.refresh());
    }
    const timer = setTimeout(retry, delay);
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", retry);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [delay, pending, router]);

  return <SessionPending exhausted={!pending && delay === undefined} />;
}
