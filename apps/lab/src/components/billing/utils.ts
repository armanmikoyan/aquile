import { formatUSD, microsToUSD } from "@/lib/billing/money";
import { BILLING_COPY, TRANSACTION_DATE_LOCALE, TRANSACTION_DISPLAY } from "./constants";
import type { EngineTransaction, EngineTransactionPage, UsageTransaction } from "./types";

const transactionDate = new Intl.DateTimeFormat(TRANSACTION_DATE_LOCALE, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function toTransaction(entry: EngineTransaction): UsageTransaction {
  const display = TRANSACTION_DISPLAY[entry.type];
  const date = transactionDate.format(new Date(entry.createdAt));

  return {
    id: entry.id,
    kind: display.kind,
    title: display.title,
    detail: entry.generationId
      ? `${BILLING_COPY.usage.generation} ${entry.generationId.slice(0, 8)}`
      : BILLING_COPY.usage.account,
    date,
    amount: `${display.sign}${formatUSD(microsToUSD(entry.amountMicros))}`,
    status: display.status,
  };
}

export function toUsagePage(data: EngineTransactionPage | null) {
  const summary = data?.summary;
  if (
    !data ||
    !Array.isArray(data.transactions) ||
    !summary ||
    !Number.isSafeInteger(summary.todayMicros) ||
    !Number.isSafeInteger(summary.monthMicros) ||
    !Number.isSafeInteger(summary.allTimeMicros)
  )
    return null;

  return {
    transactions: data.transactions.map(toTransaction),
    summary: {
      today: microsToUSD(summary.todayMicros),
      month: microsToUSD(summary.monthMicros),
      allTime: microsToUSD(summary.allTimeMicros),
    },
    nextCursor: data.nextCursor,
  };
}
