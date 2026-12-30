import { Skeleton } from "@/ui/skeleton";
import { PaneHeader } from "@/components/pane-header";
import { SETTINGS_COPY } from "./constants";
import { SettingsField } from "./settings-field";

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
