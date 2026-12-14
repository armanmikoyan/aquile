import { Suspense } from "react";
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
    <Suspense fallback={<SettingsAccountSkeleton />}>
      <AccountContent />
    </Suspense>
  );
}
