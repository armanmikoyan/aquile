import { PageHeader } from "@/components/page-header";
import { HelpGuides } from "./help-guides";
import { PageShell } from "@/ui/page-shell";
import { HelpQuestions } from "./help-questions";
import { HelpSupportCard } from "./help-support-card";

export function Help() {
  return (
    <PageShell>
      <PageHeader
        className="sm:border-b-0 sm:pb-0"
        title="Help center"
        description="Short answers, working examples and a real person when you need one."
      />
      <HelpGuides />
      <div className="mt-5 grid items-start gap-4 sm:mt-8 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_18.75rem]">
        <div className="min-w-0">
          <h2 className="section-title mb-3 font-medium">Common questions</h2>
          <HelpQuestions />
        </div>
        <HelpSupportCard />
      </div>
    </PageShell>
  );
}
