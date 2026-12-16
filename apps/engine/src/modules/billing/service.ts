import { transaction } from "@/infra/database";
import type { Transaction } from "@/infra/database/types";
import { logger } from "@/infra/logger";
import type { PageQuery } from "@/shared/types";
import { badRequest, conflict, notFound, paymentRequired, toPage } from "@/shared/utils";
import { BILLING_ERRORS, CURRENCY, PAYMENT_PROVIDER } from "./constants";
import * as paddle from "./providers/paddle";
import * as repository from "./repository";
import type {
  Balance,
  CompletedPayment,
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
  const checkout = await paddle.createCheckout({ userId, amountCents });

  try {
    await repository.insertPayment({
      userId,
      provider: PAYMENT_PROVIDER,
      providerTransactionId: checkout.transactionId,
      providerCustomerId: null,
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

/**
 * Verify a Paddle webhook and credit a completed top-up exactly once. The
 * payment row's `credited_at` claim and the ledger's unique key both guard
 * against a replayed delivery.
 */
export async function handlePaddleWebhook(rawBody: string, signature: string): Promise<void> {
  const event = await paddle.verifyWebhook(rawBody, signature).catch(() => null);

  if (!event) throw badRequest(BILLING_ERRORS.invalidWebhook);

  const payment = paddle.completedPayment(event);

  if (!payment) return;

  await transaction((tx) => creditCompletedPayment(payment, tx));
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
