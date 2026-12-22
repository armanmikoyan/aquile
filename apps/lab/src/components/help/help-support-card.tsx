import { Link } from "@/components/link";
import { EnvelopeIcon as Mail } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { HELP_COPY, SUPPORT_EMAIL } from "./constants";

export function HelpSupportCard() {
  return (
    <div className="h-fit rounded-xl bg-surface-inset p-4">
      <h3 className="text-sm tracking-[-0.02em]">{HELP_COPY.stuckTitle}</h3>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{HELP_COPY.stuckDescription}</p>
      <Button asChild size="cta-sm" className="mt-3.5 w-full">
        <Link href={`mailto:${SUPPORT_EMAIL}`}>
          <Mail weight="bold" className="size-3" />
          {SUPPORT_EMAIL}
        </Link>
      </Button>
      <div className="mt-3.5 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
        <span>{HELP_COPY.hours}</span>
        <span>{HELP_COPY.status}</span>
      </div>
    </div>
  );
}
