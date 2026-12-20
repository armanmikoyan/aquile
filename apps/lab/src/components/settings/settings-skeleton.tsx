import { PaneHeader } from "@/components/pane-header";
import { SETTINGS_COPY } from "./constants";
import { SettingsField } from "./settings-field";

const NOTIFICATION_SLOTS = [0, 1, 2, 3] as const;

/** The pane header and field labels are static; only the saved values load. */
export function SettingsAccountSkeleton() {
  return (
    <div>
      <PaneHeader title={SETTINGS_COPY.account.title} description={SETTINGS_COPY.account.description} />

      <div className="space-y-4 p-5">
        <SettingsField
          label={SETTINGS_COPY.account.email}
          hint={SETTINGS_COPY.account.emailHint}
          htmlFor="account-email"
        >
          <span aria-hidden="true" className="mt-1.5 block h-9 w-full skeleton-pulse rounded-lg bg-surface-raised" />
        </SettingsField>

        <div className="grid gap-4 sm:grid-cols-2">
          <SettingsField label={SETTINGS_COPY.account.userId}>
            <span aria-hidden="true" className="mt-1.5 block h-9 w-full skeleton-pulse rounded-lg bg-surface-raised" />
          </SettingsField>
          <SettingsField label={SETTINGS_COPY.account.createdAt}>
            <span aria-hidden="true" className="mt-1.5 block h-9 w-full skeleton-pulse rounded-lg bg-surface-raised" />
          </SettingsField>
        </div>
      </div>
    </div>
  );
}

/** The pane header is static; only the notification rows load. */
export function SettingsNotificationsSkeleton() {
  return (
    <div>
      <PaneHeader title={SETTINGS_COPY.notifications.title} description={SETTINGS_COPY.notifications.description} />

      <div className="p-5">
        <div
          aria-hidden="true"
          className="skeleton-pulse divide-y divide-border overflow-hidden rounded-xl border border-border"
        >
          {NOTIFICATION_SLOTS.map((slot) => (
            <div key={slot} className="flex items-start gap-3 px-4 py-3">
              <span className="mt-0.5 size-7 shrink-0 rounded-full bg-surface-inset" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <span className="block h-3.5 w-32 rounded bg-surface-inset" />
                <span className="block h-3 w-44 rounded bg-surface-inset" />
                <span className="block h-3 w-24 rounded bg-surface-inset" />
              </div>
              <span className="h-3 w-12 shrink-0 rounded bg-surface-inset" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
