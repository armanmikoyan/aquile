import { formatUSD } from "@/lib/billing/money";
import { Skeleton } from "@/ui/skeleton";
import { BILLING_COPY } from "./constants";
import type { UsageSummary } from "./types";
export function UsageSpending({ summary }: { summary?: UsageSummary }) {
  return (
    <section className="rounded-xl bg-surface p-4">
      <p className="card-title">{BILLING_COPY.usage.spending}</p>
      <p className="mt-1.5 detail-text">{BILLING_COPY.usage.spendingDescription}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {(["today", "month", "allTime"] as const).map((key) => (
          <div key={key}>
            <span className="detail-text">{BILLING_COPY.usage[key]}</span>
            {summary ? (
              <p className="mt-2 amount-value">{formatUSD(summary[key])}</p>
            ) : (
              <Skeleton className="mt-2 h-7 w-24 rounded" />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
