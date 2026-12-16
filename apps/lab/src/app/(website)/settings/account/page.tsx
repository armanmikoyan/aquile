import { Suspense } from "react";
import { AuthGate } from "@/components/auth/auth-gate";
import { SettingsAccountPane } from "@/components/settings/settings-account-pane";
import { SettingsAccountSkeleton } from "@/components/settings/settings-skeleton";
import type { User } from "@/components/settings/types";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineGet } from "@/lib/engine/data";

export const metadata = {
  title: "Settings",
};

async function AccountContent() {
  const data = await engineGet<{ user: User }>(ENGINE_PATHS.user);

  return <SettingsAccountPane user={data?.user ?? null} />;
}

export default function Page() {
  return (
    <AuthGate>
      <Suspense fallback={<SettingsAccountSkeleton />}>
        <AccountContent />
      </Suspense>
    </AuthGate>
  );
}
