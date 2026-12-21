import { getPaddleConfig } from "@/lib/billing/paddle";
import { PRICING_COPY } from "./constants";
import { PaddleTopUpDialog } from "./paddle-top-up-dialog";
import { isPaddleTransactionId } from "./utils";

type PaddlePaymentLinkProps = { transactionId: string | string[] };

export function PaddlePaymentLink({ transactionId }: PaddlePaymentLinkProps) {
  const { paddleClientToken, paddleEnvironment } = getPaddleConfig();
  const copy = PRICING_COPY.topUps.custom;

  if (!isPaddleTransactionId(transactionId) || !paddleClientToken) {
    return (
      <p role="alert" className="text-sm text-danger">
        {!paddleClientToken ? copy.unavailable : copy.invalidLink}
      </p>
    );
  }

  return (
    <PaddleTopUpDialog
      key={transactionId}
      transactionId={transactionId}
      token={paddleClientToken}
      environment={paddleEnvironment}
    />
  );
}
