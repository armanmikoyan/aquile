import { Environment, EventName, type EventEntity, Paddle } from "@paddle/paddle-node-sdk";
import { config } from "@/infra/config";
import { logger } from "@/infra/logger";
import { httpError, isUuid } from "@/shared/utils";
import { BILLING_ERRORS, CURRENCY, TOP_UP } from "../constants";
import type { Checkout, CompletedPayment } from "../types";

let client: Paddle | undefined;

function paddle(): Paddle {
  if (!client) {
    client = new Paddle(config.paddleApiKey(), {
      environment: config.paddleEnvironment() === "sandbox" ? Environment.sandbox : Environment.production,
    });
  }

  return client;
}

/** Create a one-off checkout whose custom data is the user and credit the webhook will apply. */
export async function createCheckout({
  userId,
  amountCents,
}: {
  userId: string;
  amountCents: number;
}): Promise<Checkout> {
  const transaction = await paddle()
    .transactions.create({
      items: [
        {
          quantity: 1,
          price: {
            productId: config.paddleProductId(),
            name: "Aquile balance",
            description: `Balance top-up of $${(amountCents / 100).toFixed(2)} USD`,
            unitPrice: { amount: String(amountCents), currencyCode: CURRENCY },
          },
        },
      ],
      customData: { userId, amountCents },
      currencyCode: CURRENCY,
    })
    .catch((error: unknown) => {
      logger.error({ err: error, userId, amountCents }, "Paddle checkout creation failed");

      throw httpError(502, BILLING_ERRORS.checkoutUnavailable);
    });

  const checkoutUrl = transaction.checkout?.url;

  if (!checkoutUrl) throw httpError(502, BILLING_ERRORS.checkoutUnavailable);

  return { transactionId: transaction.id, checkoutUrl };
}

export function verifyWebhook(rawBody: string, signature: string): Promise<EventEntity> {
  return paddle().webhooks.unmarshal(rawBody, config.paddleWebhookSecret(), signature);
}

/** The completed top-up in a signed event, or null for any event we do not credit. */
export function completedPayment(event: EventEntity): CompletedPayment | null {
  if (event.eventType !== EventName.TransactionCompleted) return null;

  const { data } = event;
  const userId = data.customData?.userId;
  const amountCents = data.customData?.amountCents;

  if (data.status !== "completed") return null;

  if (typeof userId !== "string" || !isUuid(userId)) return null;

  if (
    typeof amountCents !== "number" ||
    !Number.isInteger(amountCents) ||
    amountCents < TOP_UP.minDollars * 100 ||
    amountCents > TOP_UP.maxDollars * 100
  ) {
    return null;
  }

  if (data.currencyCode !== CURRENCY) return null;

  if (!data.items.some((item) => item.price?.productId === config.paddleProductId())) return null;

  const totals = data.details?.totals;

  if (!totals || Number(totals.subtotal) !== amountCents) return null;

  // A discount or store credit would pay less than the balance being credited.
  if (Number(totals.discount ?? 0) !== 0 || Number(totals.credit ?? 0) !== 0) return null;

  return {
    transactionId: data.id,
    userId,
    customerId: data.customerId,
    amountCents,
    raw: event,
  };
}
