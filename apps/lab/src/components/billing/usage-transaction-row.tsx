import { cn } from "cn";
import { IconBox } from "@/ui/icon-box";
import { TRANSACTION_ICONS } from "./constants";
import type { UsageTransactionRowProps } from "./types";

export function UsageTransactionRow({ transaction }: UsageTransactionRowProps) {
  const Icon = TRANSACTION_ICONS[transaction.kind];

  return (
    <div className="col-span-full grid grid-cols-subgrid items-center gap-x-3 px-3 py-3 transition-colors hover:bg-surface-hover sm:gap-x-6 sm:px-4">
      <div className="flex min-w-0 items-center gap-3">
        <IconBox className="bg-surface-raised max-sm:hidden">
          <Icon weight="bold" className="size-4" strokeWidth={1.7} />
        </IconBox>
        <span className="min-w-0 wrap-anywhere">
          <span className="block reading-label">{transaction.title}</span>
          <span className="mt-0.5 block detail-text">{transaction.detail}</span>
        </span>
      </div>
      <p className="detail-text text-right whitespace-nowrap max-sm:col-start-1 max-sm:row-start-2 max-sm:mt-0.5 max-sm:text-left">
        {transaction.date}
      </p>
      <div className="whitespace-nowrap text-right max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1">
        <p className="text-sm font-semibold tabular-nums text-foreground">{transaction.amount}</p>
        <p className={cn("mt-0.5 detail-text", transaction.status === "Refunded" && "text-foreground")}>
          {transaction.status}
        </p>
      </div>
    </div>
  );
}
