import { UsageSpending } from "./usage-spending";
import { Skeleton } from "@/ui/skeleton";
import { PaneHeader } from "@/components/pane-header";
import { BillingBalanceCard } from "./billing-balance-card";
import { BillingFooter } from "./billing-footer";
import { BillingHeader } from "./billing-header";
import { BILLING_COPY } from "./constants";

const ROW_SLOTS = [0, 1, 2, 3, 4] as const;

/** Every card is static; only the balance value waits for the engine. */
export function BillingSkeleton() {
  return (
    <div>
      <BillingHeader />

      <div className="space-y-3 p-3 sm:p-5">
        <BillingBalanceCard loading />
        <BillingFooter />
      </div>
    </div>
  );
}

/** The pane header is static; only the spending totals and ledger rows load. */
export function UsageSkeleton() {
  return (
    <div>
      <PaneHeader title={BILLING_COPY.usage.title} description={BILLING_COPY.usage.description} />

      <div className="space-y-3 p-3 sm:p-5">
        <UsageSpending />
        <div className="min-w-0 overflow-hidden rounded-xl bg-surface-inset">
          <div aria-hidden="true" className="divide-y divide-border">
            {ROW_SLOTS.map((slot) => (
              <div key={slot} className="flex items-center gap-3 px-3 py-3 sm:gap-6 sm:px-4">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Skeleton className="hidden size-8 shrink-0 rounded-lg sm:block" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-36 max-w-full rounded" />
                    <Skeleton className="h-3 w-28 max-w-full rounded" />
                    <Skeleton className="h-3 w-32 max-w-full rounded sm:hidden" />
                  </div>
                </div>
                <Skeleton className="hidden h-3 w-32 shrink-0 rounded sm:block" />
                <div className="w-24 shrink-0 space-y-2">
                  <Skeleton className="ml-auto h-3.5 w-14 rounded" />
                  <Skeleton className="ml-auto h-3 w-20 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
