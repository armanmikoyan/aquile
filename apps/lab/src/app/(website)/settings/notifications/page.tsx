import type { Notification } from "@/components/nav/types";
import { SettingsNotificationsPane } from "@/components/settings/settings-notifications-pane";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineGet } from "@/lib/engine/data";

export const metadata = {
  title: "Notifications",
};

export default async function Page() {
  const data = await engineGet<{ notifications: Notification[] }>(ENGINE_PATHS.notifications);

  return <SettingsNotificationsPane notifications={data?.notifications ?? []} />;
}
