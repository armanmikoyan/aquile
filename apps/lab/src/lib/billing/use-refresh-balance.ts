"use client";

import { useCallback, useEffect, useRef } from "react";
import { beginBalanceRead } from "./balance-store";

export function useRefreshBalance(read: () => Promise<number | null>) {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  return useCallback(async () => {
    const commit = beginBalanceRead();
    try {
      const balance = await read();
      if (mounted.current && balance !== null) commit(balance);
    } catch {
      // Keep the last confirmed balance.
    }
  }, [read]);
}
