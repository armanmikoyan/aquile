import { PaneHeader } from "@/components/pane-header";
import { Input } from "@/ui/input";
import { SETTINGS_COPY } from "./constants";
import { SettingsField } from "./settings-field";
import type { User } from "./types";

export function SettingsAccountPane({ user = null }: { user?: User | null }) {
  const created = user
    ? new Intl.DateTimeFormat(SETTINGS_COPY.account.dateLocale, {
        dateStyle: "medium",
      }).format(new Date(user.createdAt))
    : "—";

  return (
    <div>
      <PaneHeader title={SETTINGS_COPY.account.title} description={SETTINGS_COPY.account.description} />
      <div className="space-y-4 p-3 sm:p-5">
        <SettingsField
          label={SETTINGS_COPY.account.email}
          hint={SETTINGS_COPY.account.emailHint}
          htmlFor="account-email"
        >
          <Input
            id="account-email"
            type="email"
            value={user?.email ?? ""}
            readOnly
            className="mt-1.5 h-action lg:h-control cursor-default rounded-lg bg-surface-inset"
          />
        </SettingsField>

        <div className="grid gap-4 sm:grid-cols-2">
          <SettingsField label={SETTINGS_COPY.account.userId}>
            <div className="mt-1.5 flex min-h-action lg:min-h-control items-center rounded-lg bg-surface-inset px-3 py-1.5 text-label text-balance wrap-anywhere select-all tabular-nums text-muted-foreground">
              {user?.id ?? "—"}
            </div>
          </SettingsField>
          <SettingsField label={SETTINGS_COPY.account.createdAt}>
            <div className="mt-1.5 flex min-h-action lg:min-h-control items-center rounded-lg bg-surface-inset px-3 py-1.5 text-xs text-muted-foreground">
              {created}
            </div>
          </SettingsField>
        </div>
      </div>
    </div>
  );
}
