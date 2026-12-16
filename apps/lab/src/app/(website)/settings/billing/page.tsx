import { Suspense } from "react";
import { AuthGate } from "@/components/auth/auth-gate";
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

  return (
    <BillingPane
      balance={microsToUSD(data?.balance.availableMicros ?? 0)}
      reserved={microsToUSD(data?.balance.reservedMicros ?? 0)}
    />
  );
}

export default function Page() {
  return (
    <AuthGate>
      <Suspense fallback={<BillingSkeleton />}>
        <BillingContent />
      </Suspense>
    </AuthGate>
  );
}
