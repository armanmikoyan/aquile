import { Suspense } from "react";
import { AuthGate } from "@/components/auth/auth-gate";
import type { Notification } from "@/components/nav/types";
import { SettingsNotificationsPane } from "@/components/settings/settings-notifications-pane";
import { SettingsNotificationsSkeleton } from "@/components/settings/settings-skeleton";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineGet } from "@/lib/engine/data";

export const metadata = {
  title: "Notifications",
};

async function NotificationsContent() {
  const data = await engineGet<{ notifications: Notification[] }>(ENGINE_PATHS.notifications);

  return <SettingsNotificationsPane notifications={data?.notifications ?? []} />;
}

export default function Page() {
  return (
    <AuthGate>
      <Suspense fallback={<SettingsNotificationsSkeleton />}>
        <NotificationsContent />
      </Suspense>
    </AuthGate>
  );
}
