"use client";

import { useState } from "react";
import { formatUSD } from "@/lib/billing/money";
import { PaneHeader } from "@/components/pane-header";
import { Button } from "@/ui/button";
import { loadTransactionPage } from "./actions";
import { BillingReadError } from "./billing-read-error";
import { BILLING_COPY } from "./constants";
import type { UsageSummary, UsageTransaction } from "./types";
import { UsageTransactionRow } from "./usage-transaction-row";

const EMPTY_SUMMARY: UsageSummary = { today: 0, month: 0, allTime: 0 };

function appendUnique(current: UsageTransaction[], incoming: UsageTransaction[], base: UsageTransaction[]) {
  const seen = new Set([...base, ...current].map((transaction) => transaction.id));
  const next = incoming.filter((transaction) => !seen.has(transaction.id));

  return next.length === 0 ? current : [...current, ...next];
}

type UsagePaneProps = {
  transactions?: UsageTransaction[];
  summary?: UsageSummary;
  nextCursor?: string | null;
};

export function UsagePane({ unavailable, ...props }: UsagePaneProps & { unavailable?: boolean }) {
  return (
    <div>
      <PaneHeader title={BILLING_COPY.usage.title} description={BILLING_COPY.usage.description} />
      <div className="space-y-3 p-3 sm:p-5">
        {unavailable ? <BillingReadError message={BILLING_COPY.usage.unavailable} /> : <UsageHistory {...props} />}
      </div>
    </div>
  );
}

function UsageHistory({ transactions = [], summary = EMPTY_SUMMARY, nextCursor = null }: UsagePaneProps) {
  const [more, setMore] = useState<UsageTransaction[]>([]);
  const [cursor, setCursor] = useState(nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const rows = more.length === 0 ? transactions : [...transactions, ...more];

  async function loadMore() {
    if (!cursor || loading) return;

    setLoading(true);
    setError(false);

    try {
      const result = await loadTransactionPage(cursor);

      if (!result.ok) {
        setError(true);
        return;
      }

      setMore((current) => appendUnique(current, result.transactions, transactions));
      setCursor(result.nextCursor);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className="rounded-xl bg-surface p-4">
        <p className="text-xs font-medium">{BILLING_COPY.usage.spending}</p>
        <p className="mt-1 text-xs text-muted-foreground">{BILLING_COPY.usage.spendingDescription}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <span className="text-xs text-muted-foreground">{BILLING_COPY.usage.today}</span>
            <p className="mt-2 tabular-nums text-2xl leading-none tracking-[-0.03em]">{formatUSD(summary.today)}</p>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">{BILLING_COPY.usage.month}</span>
            <p className="mt-2 tabular-nums text-2xl leading-none tracking-[-0.03em]">{formatUSD(summary.month)}</p>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">{BILLING_COPY.usage.allTime}</span>
            <p className="mt-2 tabular-nums text-2xl leading-none tracking-[-0.03em]">{formatUSD(summary.allTime)}</p>
          </div>
        </div>
      </section>

      <div className="min-w-0 overflow-hidden rounded-xl bg-surface-inset">
        {rows.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-muted-foreground">{BILLING_COPY.usage.empty}</p>
        ) : (
          <div className="divide-y divide-border">
            {rows.map((transaction) => (
              <UsageTransactionRow key={transaction.id} transaction={transaction} />
            ))}
          </div>
        )}
        {cursor ? (
          <div className="border-t border-border p-3 text-center">
            <Button variant="quiet" size="xs" type="button" onClick={loadMore} disabled={loading}>
              {loading ? BILLING_COPY.usage.loadingMore : BILLING_COPY.usage.loadMore}
            </Button>
            {error ? (
              <p role="alert" className="mt-1 text-xs text-muted-foreground">
                {BILLING_COPY.usage.loadMoreError}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
}
