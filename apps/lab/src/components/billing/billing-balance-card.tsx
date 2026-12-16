import { CoinsIcon as Coins } from "@phosphor-icons/react/ssr";
import { formatUSD } from "@/components/pricing/utils";
import { BILLING_COPY } from "./constants";

export function BillingBalanceCard({
  balance = 0,
  reserved = 0,
  loading = false,
}: {
  balance?: number;
  reserved?: number;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div aria-hidden="true" className="rounded-xl bg-surface p-4">
        <div className="flex items-center gap-2">
          <span className="skeleton-pulse block h-3 w-16 rounded bg-surface-raised" />
          <span className="skeleton-pulse block h-4 w-10 rounded bg-surface-raised" />
        </div>
        <span className="skeleton-pulse mt-2 block h-3 w-52 rounded bg-surface-raised" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <span className="skeleton-pulse block h-3 w-24 rounded bg-surface-raised" />
            <span className="skeleton-pulse mt-2 block h-7 w-28 rounded bg-surface-raised" />
            <span className="skeleton-pulse mt-2 block h-3 w-28 rounded bg-surface-raised" />
          </div>
          <div>
            <span className="skeleton-pulse block h-3 w-32 rounded bg-surface-raised" />
            <span className="skeleton-pulse mt-2 block h-7 w-20 rounded bg-surface-raised" />
            <span className="skeleton-pulse mt-2 block h-3 w-36 rounded bg-surface-raised" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="rounded-xl bg-surface p-4">
      <div className="flex items-center gap-2">
        <p className="text-xs font-medium">{BILLING_COPY.balance.title}</p>
        <span className="rounded-md bg-surface-inset px-1.5 py-0.5 font-mono text-2xs text-muted-foreground">
          {BILLING_COPY.balance.tag}
        </span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{BILLING_COPY.balance.description}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Coins weight="bold" className="size-3" />
            {BILLING_COPY.balance.label}
          </span>
          <p className="mt-2 tabular-nums text-2xl leading-none tracking-[-0.03em]">{formatUSD(balance)}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            {BILLING_COPY.balance.currency} · {BILLING_COPY.balance.note}
          </p>
        </div>
        <div>
          <span className="text-xs text-muted-foreground">{BILLING_COPY.balance.reservedLabel}</span>
          <p className="mt-2 tabular-nums text-2xl leading-none tracking-[-0.02em]">{formatUSD(reserved)}</p>
          <p className="mt-2 text-xs text-muted-foreground">{BILLING_COPY.balance.reservedNote}</p>
        </div>
      </div>
    </section>
  );
}
