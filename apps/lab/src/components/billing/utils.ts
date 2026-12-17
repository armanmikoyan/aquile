import { formatUSD } from "@/components/pricing/utils";
import { microsToUSD } from "@/components/studio/utils";
import { BILLING_COPY, TRANSACTION_DATE_LOCALE, TRANSACTION_DISPLAY } from "./constants";
import type { EngineTransaction, UsageTransaction } from "./types";

export function toTransaction(entry: EngineTransaction): UsageTransaction {
  const display = TRANSACTION_DISPLAY[entry.type];
  const date = new Intl.DateTimeFormat(TRANSACTION_DATE_LOCALE, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(entry.createdAt));

  return {
    id: entry.id,
    kind: display.kind,
    title: display.title,
    detail: entry.generationId
      ? `${BILLING_COPY.usage.generation} ${entry.generationId.slice(0, 8)}`
      : BILLING_COPY.usage.account,
    date,
    amount: `${display.credit ? "+" : "−"}${formatUSD(microsToUSD(entry.amountMicros))}`,
    status: display.status,
  };
}
