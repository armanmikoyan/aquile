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

      <div className="space-y-3 p-5">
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

      <div className="space-y-3 p-5">
        <div aria-hidden="true" className="rounded-xl bg-surface p-4">
          <span className="skeleton-pulse block h-3 w-16 rounded bg-surface-raised" />
          <span className="skeleton-pulse mt-2 block h-3 w-48 rounded bg-surface-raised" />
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {ROW_SLOTS.slice(0, 3).map((slot) => (
              <div key={slot}>
                <span className="skeleton-pulse block h-3 w-20 rounded bg-surface-raised" />
                <span className="skeleton-pulse mt-2 block h-7 w-24 rounded bg-surface-raised" />
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 overflow-hidden rounded-xl bg-surface-inset">
          <div aria-hidden="true" className="divide-y divide-border">
            {ROW_SLOTS.map((slot) => (
              <div key={slot} className="flex items-center gap-3 px-4 py-3">
                <span className="skeleton-pulse size-7 shrink-0 rounded-lg bg-surface-raised" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <span className="skeleton-pulse block h-3.5 w-36 rounded bg-surface-raised" />
                  <span className="skeleton-pulse block h-3 w-48 rounded bg-surface-raised" />
                </div>
                <div className="hidden w-24 shrink-0 sm:block">
                  <span className="skeleton-pulse ml-auto block h-3 w-14 rounded bg-surface-raised" />
                </div>
                <div className="w-16 shrink-0">
                  <span className="skeleton-pulse ml-auto block h-3 w-10 rounded bg-surface-raised" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
