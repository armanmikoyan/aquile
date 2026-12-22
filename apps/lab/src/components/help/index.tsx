import { Link } from "@/components/link";
import { EnvelopeIcon as Mail } from "@phosphor-icons/react/ssr";
import { PageHeader } from "@/components/page-header";
import { PageShell } from "@/ui/page-shell";
import { Button } from "@/ui/button";
import { HELP_COPY, SUPPORT_EMAIL } from "./constants";
import { HelpGuides } from "./help-guides";
import { HelpQuestions } from "./help-questions";
import { HelpSupportCard } from "./help-support-card";

export function Help() {
  return (
    <PageShell className="px-4">
      <PageHeader
        className="max-[23rem]:flex-col max-[23rem]:items-start"
        title={HELP_COPY.title}
        description={HELP_COPY.description}
        action={
          <Button asChild variant="subtle" size="cta-sm">
            <Link href={`mailto:${SUPPORT_EMAIL}`}>
              <Mail weight="bold" className="size-3.5" />
              {HELP_COPY.contactSupport}
            </Link>
          </Button>
        }
      />

      <HelpGuides />

      <div className="mt-4 grid gap-4 sm:mt-10 sm:gap-8 lg:grid-cols-[1fr_18.75rem]">
        <div>
          <h2 className="text-base tracking-[-0.035em]">{HELP_COPY.commonQuestions}</h2>
          <div className="mt-3">
            <HelpQuestions />
          </div>
        </div>

        <HelpSupportCard />
      </div>
    </PageShell>
  );
}
