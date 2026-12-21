"use client";

import { useEffect, useState } from "react";
import { fireBalanceReward } from "@/components/sidebar/account-spotlight";
import { balanceSession, setLiveBalance } from "@/lib/billing/balance-store";
import { confirmTopUpCheckout } from "../actions";
import { TOP_UP_CONFIRM_RETRY_DELAYS_MS } from "../constants";

type Confirmation = "confirming" | "pending" | "unconfirmed" | "refunded" | "confirmed";

/** Only the Engine's confirmation of this transaction proves the top-up was applied. */
export function useTopUpConfirmation(transactionId: string, completed: boolean) {
  const [status, setStatus] = useState<Confirmation>("confirming");

  useEffect(() => {
    if (!completed) return;

    const session = balanceSession();
    let cancelled = false;
    let timer: number | undefined;

    async function confirm(attempt: number) {
      const result = await confirmTopUpCheckout(transactionId).catch(() => ({ ok: false as const, status: 503 }));
      if (cancelled || session !== balanceSession()) return;

      if (result.ok) {
        setLiveBalance(result.balance);
        setStatus("confirmed");
        fireBalanceReward();
        return;
      }

      if (result.status === 410) {
        setStatus("refunded");
        return;
      }

      const delay = TOP_UP_CONFIRM_RETRY_DELAYS_MS[attempt];
      const pending = result.status === 409;
      if (delay !== undefined && (pending || result.status >= 500)) {
        timer = window.setTimeout(() => void confirm(attempt + 1), delay);
        return;
      }

      setStatus(pending ? "pending" : "unconfirmed");
    }

    void confirm(0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [transactionId, completed]);

  return completed ? status : null;
}
