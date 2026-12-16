import { transaction } from "@/infra/database";
import type { Transaction } from "@/infra/database/types";
import { logger } from "@/infra/logger";
import { users } from "@/modules/users";
import type { PageQuery } from "@/shared/types";
import { badRequest, conflict, notFound, paymentRequired, toPage } from "@/shared/utils";
import { BILLING_ERRORS, CURRENCY, PAYMENT_PROVIDER } from "./constants";
import * as paddle from "./providers/paddle";
import * as repository from "./repository";
import type {
  Balance,
  CompletedPayment,
  PaymentReversal,
  ReserveRequest,
  Settlement,
  TopUpCheckout,
  TopUpCredit,
  TransactionPage,
} from "./types";
import { microsFromCents, reserveKey, settleKey, topUpKey, toTransactionView } from "./utils";

export async function getBalance(userId: string): Promise<Balance> {
  return repository.getBalance(userId);
}

export async function listTransactions(userId: string, query: PageQuery): Promise<TransactionPage> {
  const [rows, summary] = await Promise.all([
    repository.listForUser(userId, query.limit + 1, query.cursor),
    repository.getUsageSummary(userId),
  ]);
  const page = toPage(rows, query.limit);

  return { transactions: page.items.map(toTransactionView), nextCursor: page.nextCursor, summary };
}

/** Credit a confirmed payment; the same reference never credits twice. */
export async function topUp(credit: TopUpCredit): Promise<Balance> {
  await repository.insertEntry({
    userId: credit.userId,
    generationId: null,
    type: "top_up",
    amountMicros: credit.amountMicros,
    idempotencyKey: topUpKey(credit.reference),
  });

  return repository.getBalance(credit.userId);
}

/** Start a Paddle checkout; the balance is credited only when its webhook confirms payment. */
export async function createTopUp(userId: string, amountCents: number): Promise<TopUpCheckout> {
  const customerId = await resolveCustomerId(userId);
  const checkout = await paddle.createCheckout({ userId, amountCents, customerId });

  try {
    await repository.insertPayment({
      userId,
      provider: PAYMENT_PROVIDER,
      providerTransactionId: checkout.transactionId,
      providerCustomerId: customerId,
      status: "created",
      amountMicros: microsFromCents(amountCents),
      amountCents,
      currency: CURRENCY,
      checkoutUrl: checkout.checkoutUrl,
      raw: null,
    });
  } catch (error) {
    logger.warn({ err: error, userId }, "Could not record the started checkout");
  }

  return { transactionId: checkout.transactionId, checkoutUrl: checkout.checkoutUrl, feeCents: checkout.feeCents };
}

async function resolveCustomerId(userId: string): Promise<string | null> {
  const existing = await repository.findCustomerId(userId);

  if (existing) return existing;

  const user = await users.getById(userId);

  if (!user?.email) return null;

  return paddle.createCustomer({ userId, email: user.email });
}

async function creditCompletedPayment(payment: CompletedPayment, tx: Transaction): Promise<void> {
  await repository.upsertPayment(
    {
      userId: payment.userId,
      provider: PAYMENT_PROVIDER,
      providerTransactionId: payment.transactionId,
      providerCustomerId: payment.customerId,
      status: "completed",
      amountMicros: microsFromCents(payment.amountCents),
      amountCents: payment.amountCents,
      currency: CURRENCY,
      checkoutUrl: null,
      raw: payment.raw,
    },
    tx,
  );

  const credited = await repository.markPaymentCredited(payment.transactionId, tx);

  if (!credited) return;

  await repository.insertEntry(
    {
      userId: credited.userId,
      generationId: null,
      type: "top_up",
      amountMicros: credited.amountMicros,
      idempotencyKey: topUpKey(`${PAYMENT_PROVIDER}:${payment.transactionId}`),
    },
    tx,
  );
}

async function reverseTopUp(reversal: PaymentReversal, tx: Transaction): Promise<void> {
  const refunded = await repository.markPaymentRefunded(reversal.transactionId, tx);

  if (!refunded?.credited) return;

  await repository.insertEntry(
    {
      userId: refunded.userId,
      generationId: null,
      type: "top_up_reversal",
      amountMicros: refunded.amountMicros,
      idempotencyKey: `top-up-reversal:${PAYMENT_PROVIDER}:${reversal.transactionId}`,
    },
    tx,
  );
}

/**
 * Verify a Paddle webhook: record its event id once, then credit a completed
 * top-up or reverse an approved refund/chargeback exactly once. The payment
 * row's claims and the ledger's unique keys guard against replayed deliveries.
 */
export async function handlePaddleWebhook(rawBody: string, signature: string): Promise<void> {
  const event = await paddle.verifyWebhook(rawBody, signature).catch(() => null);

  if (!event) throw badRequest(BILLING_ERRORS.invalidWebhook);

  const payment = paddle.completedPayment(event);
  const reversal = paddle.approvedReversal(event);

  await transaction(async (tx) => {
    const fresh = await repository.recordWebhookEvent(event.eventId, event.eventType, event.occurredAt, tx);

    if (!fresh) return;

    if (payment) {
      await creditCompletedPayment(payment, tx);
      return;
    }

    if (reversal) await reverseTopUp(reversal, tx);
  });
}

/**
 * Confirm a completed checkout synchronously with Paddle and return the
 * current balance. This closes the race between the client's success event
 * and the webhook; both paths share the same idempotent credit claim.
 */
export async function confirmTopUp(userId: string, transactionId: string): Promise<Balance> {
  const payment = await paddle.completedCheckout(transactionId);

  if (!payment) throw conflict(BILLING_ERRORS.paymentPending);

  if (payment.userId !== userId) throw notFound(BILLING_ERRORS.paymentNotFound);

  return transaction(async (tx) => {
    await creditCompletedPayment(payment, tx);

    return repository.getBalance(userId, tx);
  });
}

/**
 * Hold a generation's exact price before it runs. The user's ledger is locked
 * while the balance is checked, so concurrent holds cannot overspend; holding
 * the same generation again is a no-op. A free generation holds nothing.
 */
export async function reserve(request: ReserveRequest): Promise<void> {
  if (request.amountMicros <= 0) return;

  await transaction(async (tx) => {
    await repository.lockUser(tx, request.userId);

    const key = reserveKey(request.generationId);

    if (await repository.findByKey(key, tx)) return;

    const balance = await repository.getBalance(request.userId, tx);

    if (balance.availableMicros < request.amountMicros) throw paymentRequired(BILLING_ERRORS.insufficientFunds);

    await repository.insertEntry(
      {
        userId: request.userId,
        generationId: request.generationId,
        type: "reserve",
        amountMicros: request.amountMicros,
        idempotencyKey: key,
      },
      tx,
    );
  });
}

/** End a generation's hold once, for its exact amount; a second settlement of either kind is a no-op. */
async function settle(generationId: string, type: Settlement): Promise<void> {
  const hold = await repository.findByKey(reserveKey(generationId));

  if (!hold) return;

  await repository.insertEntry({
    userId: hold.userId,
    generationId,
    type,
    amountMicros: hold.amountMicros,
    idempotencyKey: settleKey(generationId),
  });
}

/** Spend a succeeded generation's hold. */
export async function capture(generationId: string): Promise<void> {
  await settle(generationId, "capture");
}

/** Return a failed generation's hold to the available balance. */
export async function release(generationId: string): Promise<void> {
  await settle(generationId, "release");
}
