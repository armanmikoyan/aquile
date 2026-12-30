import { PaneHeader } from "@/components/pane-header";
import { Link } from "@/components/link";
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus";
import { Button } from "@/ui/button";
import { BILLING_COPY } from "./constants";

export function BillingHeader() {
  return (
    <PaneHeader
      title={BILLING_COPY.title}
      description={BILLING_COPY.description}
      action={
        <Button asChild size="cta-xs">
          <Link href="/pricing#top-ups">
            <PlusIcon weight="bold" className="size-3.5" />
            {BILLING_COPY.addFunds}
          </Link>
        </Button>
      }
    />
  );
}
