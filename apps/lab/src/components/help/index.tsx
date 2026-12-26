import { PageShell } from "@/ui/page-shell";
import { HelpQuestions } from "./help-questions";
import { HelpSupportCard } from "./help-support-card";

export function Help() {
  return (
    <PageShell className="mx-auto max-w-5xl">
      <h1 className="text-xl font-medium tracking-tight">Help center</h1>
      <div className="mt-4 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-12">
        <HelpQuestions />
        <HelpSupportCard />
      </div>
    </PageShell>
  );
}
