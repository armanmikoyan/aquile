import { BillingPane } from "@/components/billing";
import { getBalance } from "@/lib/billing/balance";

export const metadata = {
  title: "Billing",
};

export default async function Page() {
  const data = await getBalance();

  return <BillingPane balance={data.available} reserved={data.reserved} />;
}
