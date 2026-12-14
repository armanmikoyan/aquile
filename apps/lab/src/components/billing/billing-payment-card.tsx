import { CreditCardIcon as CreditCard, ShieldCheckIcon as ShieldCheck } from "@phosphor-icons/react/ssr";
import { IconBox } from "@/ui/icon-box";
import { BILLING_COPY } from "./constants";

export function BillingPaymentCard() {
  return (
    <div className="rounded-xl bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <IconBox>
            <CreditCard weight="bold" className="size-3.5" strokeWidth={1.8} />
          </IconBox>
          <div>
            <p className="text-xs font-medium">{BILLING_COPY.payment.title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{BILLING_COPY.payment.description}</p>
          </div>
        </div>
        <span className="text-xs text-muted-foreground">{BILLING_COPY.payment.network}</span>
      </div>
      <div className="mt-4 rounded-lg border border-transparent bg-surface-inset p-3">
        <div className="flex items-center gap-2">
          <ShieldCheck weight="bold" className="size-4 shrink-0 text-muted-foreground" />
          <p className="text-xs">{BILLING_COPY.payment.processor}</p>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{BILLING_COPY.payment.note}</p>
    </div>
  );
}
