import { BillingPane } from "@/components/billing";
import { PaddlePaymentLink } from "@/components/pricing/paddle-payment-link";
import { getBalance } from "@/lib/billing/balance";

export const metadata = {
  title: "Billing",
};

type BillingPageProps = { searchParams: Promise<{ _ptxn?: string | string[] }> };

export default async function Page({ searchParams }: BillingPageProps) {
  const [data, { _ptxn }] = await Promise.all([getBalance(), searchParams]);

  return (
    <BillingPane balance={data.available} reserved={data.reserved} unavailable={data.unavailable}>
      {_ptxn !== undefined ? <PaddlePaymentLink transactionId={_ptxn} /> : null}
    </BillingPane>
  );
}
