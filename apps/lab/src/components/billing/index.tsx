"use client";

import type { ReactNode } from "react";
import { useLiveBalance } from "@/lib/billing/balance-store";
import { BillingBalanceCard } from "./billing-balance-card";
import { BillingFooter } from "./billing-footer";
import { BillingHeader } from "./billing-header";
import { BillingReadError } from "./billing-read-error";
import { BILLING_COPY } from "./constants";

type BillingPaneProps = {
  balance: number;
  reserved: number;
  unavailable?: boolean;
  children?: ReactNode;
};

export function BillingPane({ balance, reserved, unavailable, children }: BillingPaneProps) {
  const liveBalance = useLiveBalance(unavailable ? undefined : balance);

  return (
    <div>
      <BillingHeader />

      <div className="space-y-3 p-3 sm:p-5">
        {children}
        {unavailable ? (
          <BillingReadError message={BILLING_COPY.balance.unavailable} />
        ) : (
          <BillingBalanceCard balance={liveBalance} reserved={reserved} />
        )}
        <BillingFooter />
      </div>
    </div>
  );
}
