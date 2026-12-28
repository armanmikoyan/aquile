import { Skeleton } from "@/ui/skeleton";
import { PaneHeader } from "@/components/pane-header";
import { SETTINGS_COPY } from "./constants";
import { SettingsField } from "./settings-field";

const NOTIFICATION_SLOTS = [0, 1, 2, 3] as const;

/** The pane header and field labels are static; only the saved values load. */
export function SettingsAccountSkeleton() {
  return (
    <div>
      <PaneHeader title={SETTINGS_COPY.account.title} description={SETTINGS_COPY.account.description} />

      <div className="space-y-4 p-3 sm:p-5">
        <SettingsField
          label={SETTINGS_COPY.account.email}
          hint={SETTINGS_COPY.account.emailHint}
          htmlFor="account-email"
        >
          <Skeleton className="mt-1.5 h-action lg:h-control w-full rounded-lg" />
        </SettingsField>

        <div className="grid gap-4 sm:grid-cols-2">
          <SettingsField label={SETTINGS_COPY.account.userId}>
            <Skeleton className="mt-1.5 h-action lg:h-control w-full rounded-lg" />
          </SettingsField>
          <SettingsField label={SETTINGS_COPY.account.createdAt}>
            <Skeleton className="mt-1.5 h-action lg:h-control w-full rounded-lg" />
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

      <div className="p-3 sm:p-5">
        <div
          aria-hidden="true"
          className="bg-surface divide-y divide-border overflow-hidden rounded-xl border border-border"
        >
          {NOTIFICATION_SLOTS.map((slot) => (
            <div key={slot} className="flex items-start gap-3 px-4 py-3">
              <Skeleton className="mt-0.5 size-7 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-32 rounded" />
                <Skeleton className="h-3 w-44 rounded" />
                <Skeleton className="h-3 w-24 rounded" />
              </div>
              <Skeleton className="h-3 w-12 shrink-0 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
