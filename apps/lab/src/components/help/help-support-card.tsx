import { EnvelopeIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { SUPPORT_EMAIL } from "./constants";

export function HelpSupportCard() {
  return (
    <aside className="rounded-lg bg-surface p-4 lg:sticky lg:top-16">
      <h2 className="card-title">Need more help?</h2>
      <p className="mt-1.5 description-text">Tell us what happened and what you expected.</p>
      <Button asChild size="cta-sm" className="mt-4 w-full">
        <a href={`mailto:${SUPPORT_EMAIL}`}>
          <EnvelopeIcon aria-hidden />
          Contact support
        </a>
      </Button>
    </aside>
  );
}
