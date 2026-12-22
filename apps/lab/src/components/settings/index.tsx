import { PageHeader } from "@/components/page-header";
import { PageShell } from "@/ui/page-shell";
import { SETTINGS_COPY } from "./constants";
import { SettingsNav } from "./settings-nav";
import type { SettingsProps } from "./types";

export function Settings({ children }: SettingsProps) {
  return (
    <PageShell className="px-4">
      <PageHeader title={SETTINGS_COPY.title} description={SETTINGS_COPY.description} />
      <div className="mt-2 grid gap-2 sm:mt-5 sm:gap-4 lg:grid-cols-[9.75rem_1fr]">
        <SettingsNav />
        <div className="min-w-0 overflow-hidden rounded-xl bg-surface">{children}</div>
      </div>
    </PageShell>
  );
}
