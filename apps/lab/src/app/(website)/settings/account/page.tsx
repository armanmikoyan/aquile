import { SettingsAccountPane } from "@/components/settings/settings-account-pane";
import type { User } from "@/components/settings/types";
import { ENGINE_PATHS } from "@/lib/engine/constants";
import { engineGet } from "@/lib/engine/data";

export const metadata = {
  title: "Settings",
};

export default async function Page() {
  const data = await engineGet<{ user: User }>(ENGINE_PATHS.user);

  return <SettingsAccountPane user={data?.user ?? null} />;
}
