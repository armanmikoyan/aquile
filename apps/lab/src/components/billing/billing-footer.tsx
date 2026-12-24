import { Link } from "@/components/link";
import { ArrowRightIcon as ArrowRight } from "@phosphor-icons/react/ssr";
import { BILLING_COPY } from "./constants";

export function BillingFooter() {
  return (
    <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl bg-surface px-4 py-3 sm:flex-row sm:items-center">
      <p className="text-xs text-muted-foreground">{BILLING_COPY.footer.note}</p>
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <Link href="/settings/usage" className="text-muted-foreground transition-colors hover:text-foreground">
          {BILLING_COPY.footer.usage}
        </Link>
        <Link href="/help" className="text-muted-foreground transition-colors hover:text-foreground">
          {BILLING_COPY.footer.help}
        </Link>
        <Link
          href="/terms#tax"
          className="flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          {BILLING_COPY.footer.tax}
          <ArrowRight weight="bold" className="size-2.5" />
        </Link>
      </div>
    </div>
  );
}
