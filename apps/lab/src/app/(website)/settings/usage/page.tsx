import type { EngineTransactionPage } from "@/components/billing/types";
import { UsagePane } from "@/components/billing/usage-pane";
import { toUsagePage } from "@/components/billing/utils";
import { transactionsPath } from "@/lib/billing/query";
import { engineGet } from "@/lib/engine/data";

export const metadata = {
  title: "Usage",
};

export default async function Page() {
  const page = toUsagePage(await engineGet<EngineTransactionPage>(transactionsPath()));

  return page ? <UsagePane {...page} /> : <UsagePane unavailable />;
}
