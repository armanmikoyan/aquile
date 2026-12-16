import { Environment, EventName, type EventEntity, Paddle } from "@paddle/paddle-node-sdk";
import { config } from "@/infra/config";
import { logger } from "@/infra/logger";
import { httpError, isUuid } from "@/shared/utils";
import { BILLING_ERRORS, CURRENCY, TOP_UP } from "../constants";
import type { Checkout, CompletedPayment, PaymentReversal } from "../types";
import { processingFeeCents } from "../utils";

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
  customerId,
}: {
  userId: string;
  amountCents: number;
  customerId?: string | null;
}): Promise<Checkout> {
  const feeCents = processingFeeCents(amountCents);
  const transaction = await paddle()
    .transactions.create({
      ...(customerId ? { customerId } : {}),
      items: [
        {
          quantity: 1,
          price: {
            productId: config.paddleProductId(),
            name: "Aquile balance",
            description: `Balance top-up of $${(amountCents / 100).toFixed(2)} USD`,
            unitPrice: { amount: String(amountCents), currencyCode: CURRENCY },
            taxMode: "account_setting",
          },
        },
        {
          quantity: 1,
          price: {
            productId: config.paddleProductId(),
            name: "Payment processing fee",
            description: `Payment processing fee for the $${(amountCents / 100).toFixed(2)} top-up`,
            unitPrice: { amount: String(feeCents), currencyCode: CURRENCY },
            taxMode: "account_setting",
          },
        },
      ],
      customData: { userId, amountCents, processingFeeCents: feeCents },
      currencyCode: CURRENCY,
    })
    .catch((error: unknown) => {
      logger.error({ err: error, userId, amountCents }, "Paddle checkout creation failed");

      throw httpError(502, BILLING_ERRORS.checkoutUnavailable);
    });

  const checkoutUrl = transaction.checkout?.url;

  if (!checkoutUrl) throw httpError(502, BILLING_ERRORS.checkoutUnavailable);

  return { transactionId: transaction.id, checkoutUrl, feeCents };
}

export function verifyWebhook(rawBody: string, signature: string): Promise<EventEntity> {
  return paddle().webhooks.unmarshal(rawBody, config.paddleWebhookSecret(), signature);
}

/** Create a Paddle customer so checkout can be pre-filled for a signed-in user. */
export async function createCustomer({ userId, email }: { userId: string; email: string }): Promise<string | null> {
  try {
    const customer = await paddle().customers.create({ email, customData: { userId } });

    return customer.id;
  } catch (error) {
    logger.warn({ err: error, userId }, "Paddle customer creation failed");

    return null;
  }
}

type CompletedTransactionSource = {
  id: string;
  status: string;
  customerId?: string | null;
  customData?: Record<string, unknown> | null;
  currencyCode: string;
  items: { price?: { productId?: string | null } | null }[];
  details?: {
    totals?: {
      subtotal?: string | number | null;
      total?: string | number | null;
      grandTotal?: string | number | null;
      discount?: string | number | null;
      credit?: string | number | null;
    } | null;
  } | null;
};

function completedTransaction(data: CompletedTransactionSource, raw: unknown): CompletedPayment | null {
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

  if (!totals) return null;

  const subtotal = Number(totals.subtotal ?? totals.total);
  const paid = Number(totals.grandTotal ?? totals.total);
  const minimumSubtotal = amountCents + processingFeeCents(amountCents);

  if (!Number.isFinite(subtotal) || subtotal < minimumSubtotal) return null;

  if (!Number.isFinite(paid) || paid < subtotal) return null;

  if (Number(totals.discount ?? 0) !== 0 || Number(totals.credit ?? 0) !== 0) return null;

  return {
    transactionId: data.id,
    userId,
    customerId: data.customerId ?? null,
    amountCents,
    raw,
  };
}

/** The completed top-up in a signed event, or null for any event we do not credit. */
export function completedPayment(event: EventEntity): CompletedPayment | null {
  if (event.eventType !== EventName.TransactionCompleted) return null;

  return completedTransaction(event.data as unknown as CompletedTransactionSource, event);
}

type AdjustmentSource = {
  id?: unknown;
  status?: unknown;
  action?: unknown;
  transactionId?: unknown;
};

/** An approved refund or chargeback in a signed event, or null for anything else. */
export function approvedReversal(event: EventEntity): PaymentReversal | null {
  if (event.eventType !== EventName.AdjustmentCreated && event.eventType !== EventName.AdjustmentUpdated) return null;

  const data = event.data as unknown as AdjustmentSource;

  if (data.status !== "approved" || (data.action !== "refund" && data.action !== "chargeback")) return null;

  if (typeof data.id !== "string" || typeof data.transactionId !== "string") return null;

  return { adjustmentId: data.id, transactionId: data.transactionId, raw: event };
}

/** Ask Paddle directly whether a checkout completed, so the credit does not wait for the webhook. */
export async function completedCheckout(transactionId: string): Promise<CompletedPayment | null> {
  const transaction = await paddle()
    .transactions.get(transactionId)
    .catch((error: unknown) => {
      logger.error({ err: error, transactionId }, "Paddle transaction lookup failed");

      throw httpError(502, BILLING_ERRORS.paymentVerificationFailed);
    });

  return completedTransaction(transaction as unknown as CompletedTransactionSource, transaction);
}
