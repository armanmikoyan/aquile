import { Link } from "@/components/link";
import { DownloadSimpleIcon as Download } from "@phosphor-icons/react/ssr";
import { PaneHeader } from "@/components/pane-header";
import { Button } from "@/ui/button";
import { BillingBalanceCard } from "./billing-balance-card";
import { BillingFooter } from "./billing-footer";
import { BillingHeader } from "./billing-header";
import { BillingLowBalanceCard } from "./billing-low-balance-card";
import { BillingPaymentCard } from "./billing-payment-card";
import { BILLING_COPY } from "./constants";

const ROW_SLOTS = [0, 1, 2, 3, 4] as const;

/** Every card is static; only the balance value waits for the engine. */
export function BillingSkeleton() {
  return (
    <div>
      <BillingHeader />

      <div className="p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <BillingBalanceCard loading />
          <BillingPaymentCard />
          <BillingLowBalanceCard />
        </div>

        <BillingFooter />
      </div>
    </div>
  );
}

/** The pane header and receipt footer are static; only the ledger rows load. */
export function UsageSkeleton() {
  return (
    <div>
      <PaneHeader
        title={BILLING_COPY.usage.title}
        description={BILLING_COPY.usage.description}
        action={
          <Button variant="quiet" className="shrink-0 border-transparent">
            <Download weight="bold" className="size-3" />
            {BILLING_COPY.receipts.download}
          </Button>
        }
      />

      <div className="p-5">
        <div className="min-w-0 overflow-hidden rounded-xl bg-surface-inset">
          <div aria-hidden="true" className="skeleton-pulse divide-y divide-border ">
            {ROW_SLOTS.map((slot) => (
              <div key={slot} className="flex items-center gap-3 px-4 py-3">
                <span className="size-7 shrink-0 rounded-lg border border-transparent bg-surface-inset" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <span className="block h-3.5 w-36 rounded bg-surface-inset" />
                  <span className="block h-3 w-48 rounded bg-surface-inset" />
                </div>
                <div className="hidden w-24 shrink-0 sm:block">
                  <span className="ml-auto block h-3 w-14 rounded bg-surface-inset" />
                </div>
                <div className="w-16 shrink-0">
                  <span className="ml-auto block h-3 w-10 rounded bg-surface-inset" />
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-border p-3 text-center">
            <Link href="/help" className="text-xs text-muted-foreground transition-colors hover:text-foreground">
              {BILLING_COPY.receipts.history}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
