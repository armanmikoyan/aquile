"use client";

import { useRequireAuth } from "@/components/auth/hooks";
import { SessionRetry } from "./session-retry";
import type { AuthGateProps } from "./types";

export function AuthGate({ children }: AuthGateProps) {
  const { user, loading, unavailable } = useRequireAuth();

  if (unavailable) return <SessionRetry />;
  if (loading || !user) return null;

  return <>{children}</>;
}
