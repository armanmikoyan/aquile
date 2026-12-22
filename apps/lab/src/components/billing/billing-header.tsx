import { Link } from "@/components/link";
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus";
import { Button } from "@/ui/button";
import { BILLING_COPY } from "./constants";

export function BillingHeader() {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border px-3 py-3 sm:px-5 sm:py-4">
      <div>
        <h2 className="text-sm">{BILLING_COPY.title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{BILLING_COPY.description}</p>
      </div>
      <Button asChild size="cta-xs" className="shrink-0">
        <Link href="/pricing#top-ups">
          <PlusIcon weight="bold" className="size-3.5" />
          {BILLING_COPY.addFunds}
        </Link>
      </Button>
    </div>
  );
}
