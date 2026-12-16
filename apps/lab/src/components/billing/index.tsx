import { BillingBalanceCard } from "./billing-balance-card";
import { BillingFooter } from "./billing-footer";
import { BillingHeader } from "./billing-header";

export function BillingPane({ balance = 0, reserved = 0 }: { balance?: number; reserved?: number }) {
  return (
    <div>
      <BillingHeader />

      <div className="space-y-3 p-5">
        <BillingBalanceCard balance={balance} reserved={reserved} />
        <BillingFooter />
      </div>
    </div>
  );
}
