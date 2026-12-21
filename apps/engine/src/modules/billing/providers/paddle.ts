import {
  type AdjustmentCreatedEvent,
  Environment,
  EventName,
  type EventEntity,
  Paddle,
  type Transaction,
  type TransactionAdjustment,
  type TransactionCompletedEvent,
} from "@paddle/paddle-node-sdk";
import { config } from "@/infra/config";
import { logger } from "@/infra/logger";
import { httpError, isNonEmptyText, isRecord, isUuid } from "@/shared/utils";
import { BILLING_ERRORS, CURRENCY, TOP_UP } from "../constants";
import type { Checkout, CompletedPayment, PaymentLines, PaymentReversal } from "../types";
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
            taxMode: "external",
          },
        },
        {
          quantity: 1,
          price: {
            productId: config.paddleProductId(),
            name: "Payment processing fee",
            description: `Payment processing fee for the $${(amountCents / 100).toFixed(2)} top-up`,
            unitPrice: { amount: String(feeCents), currencyCode: CURRENCY },
            taxMode: "external",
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

type CompletedTransactionSource = TransactionCompletedEvent["data"] | Transaction;

/** SDK money is an integer string. Never coerce blank, exponent, fractional or unsafe values. */
function cents(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;

  const amount = Number(value);

  return Number.isSafeInteger(amount) ? amount : null;
}

function paymentLines(data: CompletedTransactionSource, amountCents: number): PaymentLines | null {
  const lines = data.details?.lineItems;
  const totals = data.details?.totals;
  const feeCents = processingFeeCents(amountCents);

  if (!totals || lines?.length !== 2 || data.items?.length !== 2 || !data.payments?.length) return null;
  if (data.customData?.processingFeeCents !== feeCents || data.discountId) return null;
  if (
    totals.currencyCode !== CURRENCY ||
    cents(totals.discount) !== 0 ||
    cents(totals.credit) !== 0 ||
    cents(totals.creditToBalance) !== 0 ||
    cents(totals.balance) !== 0
  ) {
    return null;
  }

  let principalId = "";
  let principalSubtotalCents = 0;
  let feeId = "";
  let subtotal = 0;
  let tax = 0;

  for (const { price, quantity } of data.items) {
    if (
      !price ||
      !isNonEmptyText(price.id) ||
      price.productId !== config.paddleProductId() ||
      quantity !== 1 ||
      price.unitPrice?.currencyCode !== CURRENCY
    ) {
      return null;
    }

    const line = lines.find((candidate) => candidate.priceId === price.id);

    if (
      !line?.totals ||
      !isNonEmptyText(line.id) ||
      line.quantity !== 1 ||
      (line.product && line.product.id !== price.productId) ||
      cents(line.totals.discount) !== 0
    ) {
      return null;
    }

    const unit = cents(price.unitPrice.amount);
    const net = cents(line.totals.subtotal);
    const includedTax = cents(line.totals.tax);
    const gross = cents(line.totals.total);

    if (!net || includedTax === null || gross !== net + includedTax) return null;

    // Legacy account settings can include tax in the face price. An external price
    // must always cover the entire face value *before* tax.
    const exclusive = ["external", "account_setting", "location"].includes(price.taxMode) && net === unit;
    const inclusive = ["internal", "account_setting", "location"].includes(price.taxMode) && gross === unit;

    if (!exclusive && !inclusive) return null;
    if (unit === amountCents) {
      principalId = line.id;
      principalSubtotalCents = net;
    } else if (unit === feeCents) {
      feeId = line.id;
    } else {
      return null;
    }
    subtotal += net;
    tax += includedTax;
  }

  const total = subtotal + tax;

  if (
    !principalId ||
    !feeId ||
    principalId === feeId ||
    !Number.isSafeInteger(total) ||
    cents(totals.subtotal) !== subtotal ||
    cents(totals.tax) !== tax ||
    cents(totals.total) !== total ||
    cents(totals.grandTotal) !== total
  ) {
    return null;
  }

  let captured = 0;
  for (const payment of data.payments) {
    if (payment.status !== "captured") continue;
    const amount = cents(payment.amount);
    if (amount === null) return null;
    captured += amount;
  }
  if (captured !== total) return null;

  return { principalId, principalSubtotalCents, feeId };
}

/** Already verified at credit time. Recover line identity from the original
 * snapshot without re-pricing old checkouts against today's product or fee. */
export function storedPaymentLines(raw: unknown, amountCents: number): PaymentLines {
  const transaction = isRecord(raw) && "data" in raw ? raw.data : raw;
  const items = isRecord(transaction) ? transaction.items : null;
  const lines = isRecord(transaction) && isRecord(transaction.details) ? transaction.details.lineItems : null;
  if (!Array.isArray(items) || !Array.isArray(lines) || items.length !== 2 || lines.length !== 2) {
    throw httpError(502, BILLING_ERRORS.paymentVerificationFailed);
  }
  const prices = items.filter((item) => cents(item.price?.unitPrice?.amount) === amountCents);
  const priceId: unknown = prices[0]?.price?.id;
  const principal = lines.find((line) => line.priceId === priceId);
  const fee = lines.find((line) => line.priceId !== priceId);
  const net = cents(principal?.totals?.subtotal);
  if (
    prices.length !== 1 ||
    !isNonEmptyText(priceId) ||
    !isNonEmptyText(principal?.id) ||
    !isNonEmptyText(fee?.id) ||
    principal.id === fee.id ||
    !net ||
    net > amountCents
  ) {
    throw httpError(502, BILLING_ERRORS.paymentVerificationFailed);
  }
  return { principalId: principal.id, feeId: fee.id, principalSubtotalCents: net };
}

function completedTransaction(data: CompletedTransactionSource, raw: unknown): CompletedPayment | null {
  const userId = data.customData?.userId;
  const amountCents = data.customData?.amountCents;

  if (data.status !== "completed" || !isNonEmptyText(data.id)) return null;

  if (typeof userId !== "string" || !isUuid(userId)) return null;

  if (
    typeof amountCents !== "number" ||
    !Number.isSafeInteger(amountCents) ||
    amountCents % 100 !== 0 ||
    amountCents < TOP_UP.minDollars * 100 ||
    amountCents > TOP_UP.maxDollars * 100
  ) {
    return null;
  }

  if (data.currencyCode !== CURRENCY) return null;

  const lines = paymentLines(data, amountCents);
  if (!lines) return null;

  return {
    transactionId: data.id,
    userId,
    customerId: data.customerId ?? null,
    amountCents,
    lines,
    adjustments: [],
    raw,
  };
}

/** The completed top-up in a signed event, or null for any event we do not credit. */
export function completedPayment(event: EventEntity): CompletedPayment | null {
  if (event.eventType !== EventName.TransactionCompleted) return null;

  return completedTransaction(event.data, event);
}

/** A shared Paddle account may also sell products unrelated to our top-ups. */
export function unrelatedCompletion(event: TransactionCompletedEvent): boolean {
  const { items, customData } = event.data;
  return (
    customData?.amountCents === undefined &&
    customData?.processingFeeCents === undefined &&
    items?.length > 0 &&
    items.every(({ price }) => isNonEmptyText(price?.productId) && price.productId !== config.paddleProductId())
  );
}

function adjustment(data: AdjustmentCreatedEvent["data"] | TransactionAdjustment): PaymentReversal | null {
  const { action, status, id, transactionId } = data;
  if (action !== "refund" && action !== "chargeback" && action !== "chargeback_reverse") return null;
  const reversed = action === "chargeback" && status === "reversed";
  if (status !== "approved" && !reversed) return null;
  if (!isNonEmptyText(id) || !isNonEmptyText(transactionId) || data.currencyCode !== CURRENCY || !data.items?.length) {
    throw httpError(502, BILLING_ERRORS.paymentVerificationFailed);
  }

  const items = data.items.map(({ itemId, totals, type }) => {
    const subtotalCents = cents(totals?.subtotal);
    const tax = cents(totals?.tax);
    if (
      !isNonEmptyText(itemId) ||
      subtotalCents === null ||
      tax === null ||
      cents(totals?.total) !== subtotalCents + tax ||
      (type === "tax" && subtotalCents !== 0)
    ) {
      throw httpError(502, BILLING_ERRORS.paymentVerificationFailed);
    }
    return { itemId, subtotalCents };
  });

  // Lookup and delivery may serialize the same lines in a different order.
  items.sort((a, b) => a.itemId.localeCompare(b.itemId) || a.subtotalCents - b.subtotalCents);
  return { adjustmentId: id, transactionId, action, reversed, items };
}

/** An approved refund or chargeback in a signed event, or null for anything else. */
export function approvedReversal(event: EventEntity): PaymentReversal | null {
  if (event.eventType !== EventName.AdjustmentCreated && event.eventType !== EventName.AdjustmentUpdated) return null;

  return adjustment(event.data);
}

/** Ask Paddle directly whether a checkout completed, so the credit does not wait for the webhook. */
export async function completedCheckout(transactionId: string): Promise<CompletedPayment | null> {
  const transaction = await paddle()
    .transactions.get(transactionId, { include: ["adjustments"] })
    .catch((error: unknown) => {
      logger.error({ err: error, transactionId }, "Paddle transaction lookup failed");

      throw httpError(502, BILLING_ERRORS.paymentVerificationFailed);
    });

  if (transaction.id !== transactionId || transaction.status !== "completed") return null;
  const payment = completedTransaction(transaction, transaction);
  if (!payment) throw httpError(502, BILLING_ERRORS.paymentVerificationFailed);

  for (const item of transaction.adjustments ?? []) {
    const reversal = adjustment(item);
    if (!reversal) continue;
    if (reversal.transactionId !== transactionId) throw httpError(502, BILLING_ERRORS.paymentVerificationFailed);
    payment.adjustments.push(reversal);
  }
  const adjusted = transaction.details?.adjustedTotals;
  if (adjusted && !payment.adjustments.length && adjusted.grandTotal !== transaction.details?.totals?.grandTotal) {
    throw httpError(502, BILLING_ERRORS.paymentVerificationFailed);
  }
  return payment;
}
