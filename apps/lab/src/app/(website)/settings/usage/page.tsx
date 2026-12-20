import type { EngineTransactionPage } from "@/components/billing/types";
import { UsagePane } from "@/components/billing/usage-pane";
import { toTransaction } from "@/components/billing/utils";
import { microsToUSD } from "@/lib/billing/money";
import { transactionsPath } from "@/lib/billing/query";
import { engineGet } from "@/lib/engine/data";

export const metadata = {
  title: "Usage",
};

export default async function Page() {
  const data = await engineGet<EngineTransactionPage>(transactionsPath());

  const transactions = data?.transactions.map(toTransaction) ?? [];
  const summary = {
    today: microsToUSD(data?.summary?.todayMicros ?? 0),
    month: microsToUSD(data?.summary?.monthMicros ?? 0),
    allTime: microsToUSD(data?.summary?.allTimeMicros ?? 0),
  };

  return <UsagePane transactions={transactions} summary={summary} nextCursor={data?.nextCursor ?? null} />;
}
