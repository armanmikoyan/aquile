import { Suspense } from "react";
import type { EngineTransaction } from "@/components/billing/types";
import { UsagePane } from "@/components/billing/usage-pane";
import { UsageSkeleton } from "@/components/billing/billing-skeleton";
import { toTransaction } from "@/components/billing/utils";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineGet } from "@/lib/engine/data";

export const metadata = {
  title: "Usage",
};

async function UsageContent() {
  const data = await engineGet<{ transactions: EngineTransaction[] }>(ENGINE_PATHS.transactions);

  return <UsagePane transactions={data?.transactions.map(toTransaction) ?? []} />;
}

export default function Page() {
  return (
    <Suspense fallback={<UsageSkeleton />}>
      <UsageContent />
    </Suspense>
  );
}
