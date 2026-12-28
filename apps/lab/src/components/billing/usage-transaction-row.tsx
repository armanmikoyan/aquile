import { cn } from "cn";
import { IconBox } from "@/ui/icon-box";
import { TRANSACTION_ICONS } from "./constants";
import type { UsageTransactionRowProps } from "./types";

export function UsageTransactionRow({ transaction }: UsageTransactionRowProps) {
  const Icon = TRANSACTION_ICONS[transaction.kind];

  return (
    <div className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-hover">
      <IconBox>
        <Icon weight="bold" className="size-3.5" strokeWidth={1.7} />
      </IconBox>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium">{transaction.title}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{transaction.detail}</p>
      </div>
      <div className="hidden shrink-0 text-right sm:block">
        <p className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">{transaction.date}</p>
      </div>
      <div className="min-w-16 shrink-0 whitespace-nowrap text-right">
        <p
          className={cn(
            "tabular-nums text-xs",
            transaction.amount.startsWith("+") ? "text-foreground" : "text-muted-foreground",
          )}
        >
          <span className="tabular-nums font-normal">{transaction.amount}</span>
        </p>
        <p
          className={cn(
            "mt-0.5 text-xs",
            transaction.status === "Refunded" ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {transaction.status}
        </p>
      </div>
    </div>
  );
}
