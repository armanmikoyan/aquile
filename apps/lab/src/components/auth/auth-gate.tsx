"use client";

import { useRequireAuth } from "@/components/auth/hooks";
import { SessionPending } from "./session-retry";
import type { AuthGateProps } from "./types";

export function AuthGate({ children }: AuthGateProps) {
  const { user, loading, unavailable, exhausted } = useRequireAuth();

  if (unavailable) return <SessionPending exhausted={exhausted} />;
  if (loading || !user) return null;

  return <>{children}</>;
}
