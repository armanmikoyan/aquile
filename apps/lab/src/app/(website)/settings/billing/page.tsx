import { Suspense } from "react";
import { BillingPane } from "@/components/billing";
import { BillingSkeleton } from "@/components/billing/billing-skeleton";
import type { EngineBalance } from "@/components/billing/types";
import { microsToUSD } from "@/components/studio/utils";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineGet } from "@/lib/engine/data";

export const metadata = {
  title: "Billing",
};

async function BillingContent() {
  const data = await engineGet<{ balance: EngineBalance }>(ENGINE_PATHS.balance);

  return <BillingPane balance={microsToUSD(data?.balance.availableMicros ?? 0)} />;
}

export default function Page() {
  return (
    <Suspense fallback={<BillingSkeleton />}>
      <BillingContent />
    </Suspense>
  );
}
