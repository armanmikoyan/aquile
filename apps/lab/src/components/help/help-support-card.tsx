import { EnvelopeIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { SUPPORT_EMAIL } from "./constants";

export function HelpSupportCard() {
  return (
    <aside className="rounded-lg bg-surface p-4 lg:sticky lg:top-16">
      <h2 className="font-sans text-sm font-medium">Need more help?</h2>
      <p className="mt-2 text-label leading-relaxed text-muted-foreground">
        Tell us what happened and what you expected.
      </p>
      <Button asChild size="cta-sm" className="mt-4 w-full">
        <a href={`mailto:${SUPPORT_EMAIL}`}>
          <EnvelopeIcon aria-hidden />
          Contact support
        </a>
      </Button>
    </aside>
  );
}
