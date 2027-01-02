import type { TopUpStatus } from "@aquile/contracts/billing";
import { transaction } from "@/infra/database";
import type { Transaction } from "@/infra/database/types";
import { logger } from "@/infra/logger";
import { users } from "@/modules/users";
import type { PageQuery } from "@/shared/types";
import { badRequest, conflict, httpError, notFound, paymentRequired, toPage } from "@/shared/utils";
import { BILLING_ERRORS, PROCESSING_FEE, CURRENCY, PAYMENT_PROVIDER } from "./constants";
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
import { microsFromCents, reserveKey, reversedPrincipalCents, settleKey, topUpKey, toTransactionView } from "./utils";

export async function getTopUp(userId: string, transactionId: string): Promise<TopUpStatus> {
  const status = await repository.topUpStatus(userId, transactionId);
  if (!status) throw notFound(BILLING_ERRORS.paymentNotFound);
  return status === "credited" ? { status, balance: await repository.getBalance(userId) } : { status };
}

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

const openingCheckouts = new Map<string, Promise<TopUpCheckout>>();

/** Share overlapping clicks without reusing a closed checkout for a new purchase. */
export function createTopUp(userId: string, amountCents: number): Promise<TopUpCheckout> {
  const key = userId + ":" + amountCents;
  const pending = openingCheckouts.get(key);
  if (pending) return pending;

  const checkout = openCheckout(userId, amountCents).finally(() => openingCheckouts.delete(key));
  openingCheckouts.set(key, checkout);
  return checkout;
}

async function openCheckout(userId: string, amountCents: number): Promise<TopUpCheckout> {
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
      raw: { feeVersion: PROCESSING_FEE.version, feeCents: checkout.feeCents },
    });
  } catch (error) {
    logger.warn({ err: error, userId }, "Could not record the started checkout");
    throw httpError(503, "Checkout could not be saved. Please try again.");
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

async function storeCompletedPayment(payment: CompletedPayment, tx: Transaction): Promise<void> {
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

  for (const adjustment of payment.adjustments) await repository.recordAdjustment(adjustment, tx);
}

/** Confirmation and webhooks share one lock, durable adjustment set and ledger
 * claim. A reversal can precede both the checkout insert and the completion. */
async function reconcilePayment(event: CompletedPayment | PaymentReversal, tx: Transaction): Promise<boolean> {
  const { transactionId } = event;
  await repository.lockPayment(transactionId, tx);

  if ("adjustmentId" in event) await repository.recordAdjustment(event, tx);
  else await storeCompletedPayment(event, tx);

  const payment = await repository.lockConfirmedPayment(transactionId, tx);
  if (!payment) {
    if ("adjustmentId" in event) return false;
    throw new Error("Missing confirmed Paddle payment");
  }

  const { amountCents, userId, revision, credited, reversedCents } = payment;
  // Pre-migration full refunds have no adjustment IDs to match against.
  if (revision === 0 && reversedCents === amountCents) return false;

  const lines = "lines" in event ? event.lines : paddle.storedPaymentLines(payment.raw, amountCents);
  const target = reversedPrincipalCents(amountCents, lines, await repository.listAdjustments(transactionId, tx));
  const funded = target < amountCents;
  if (target === reversedCents && (credited || !funded)) return funded;

  await repository.lockUser(tx, userId);
  await repository.claimPayment(transactionId, revision, target, tx);

  const reference = `${PAYMENT_PROVIDER}:${transactionId}`;
  if (!credited) {
    // No transient spendable credit or spurious ledger rows for a fully
    // refunded checkout. A later chargeback undo can still fund it once.
    if (!funded) return false;
    const credit = await repository.insertEntry(
      {
        userId,
        generationId: null,
        type: "top_up",
        amountMicros: microsFromCents(amountCents),
        idempotencyKey: topUpKey(reference),
      },
      tx,
    );
    if (!credit) throw new Error("Paddle credit already exists without its payment claim");
  }

  const delta = target - (credited ? reversedCents : 0);
  if (delta !== 0) {
    const entry = await repository.insertEntry(
      {
        userId,
        generationId: null,
        type: delta > 0 ? "top_up_reversal" : "top_up",
        amountMicros: microsFromCents(Math.abs(delta)),
        idempotencyKey: `top-up-${delta > 0 ? "reversal" : "restoration"}:${reference}:${revision + 1}`,
      },
      tx,
    );
    if (!entry) throw new Error("Paddle adjustment already exists without its payment claim");
  }
  return funded;
}

/**
 * Verify a Paddle webhook: record its event id once, then credit a completed
 * top-up or reverse an approved refund/chargeback exactly once. The payment
 * row's claims and the ledger's unique keys guard against replayed deliveries.
 */
export async function handlePaddleWebhook(rawBody: string, signature: string): Promise<void> {
  const event = await paddle.verifyWebhook(rawBody, signature).catch(() => null);

  if (!event) throw badRequest(BILLING_ERRORS.invalidWebhook);

  const change = paddle.completedPayment(event) ?? paddle.approvedReversal(event);
  if (!change && event.eventType === "transaction.completed") {
    if (paddle.unrelatedCompletion(event) && !(await repository.hasPayment(event.data.id))) return;
    logger.error({ eventId: event.eventId, transactionId: event.data.id }, "Unverified completed Paddle payment");
    throw httpError(502, BILLING_ERRORS.paymentVerificationFailed);
  }

  await transaction(async (tx) => {
    const fresh = await repository.recordWebhookEvent(event.eventId, event.eventType, event.occurredAt, tx);

    if (fresh && change) await reconcilePayment(change, tx);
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

  const balance = await transaction(async (tx) => {
    if (!(await reconcilePayment(payment, tx))) return null;
    return repository.getBalance(userId, tx);
  });

  // Commit any newly discovered adjustments before reporting the refund.
  if (!balance) throw httpError(410, BILLING_ERRORS.paymentRefunded);
  return balance;
}

/** Close an unpaid admission without charging a customer during recovery. */
export async function cancelIfUnfunded(userId: string, generationId: string): Promise<boolean> {
  return transaction(async (tx) => {
    await repository.lockUser(tx, userId);
    if (await repository.findByKey(reserveKey(generationId), tx)) return false;
    await repository.cancelReservation(tx, generationId);
    return true;
  });
}

/**
 * Hold a generation's exact price before it runs. The user's ledger is locked
 * while the balance is checked, so concurrent holds cannot overspend; holding
 * the same generation again is a no-op. A free generation holds nothing.
 */
export async function reserve(request: ReserveRequest, existing?: Transaction): Promise<void> {
  if (request.amountMicros <= 0) return;

  if (existing) {
    return reserveInTransaction(request, existing);
  }

  await transaction((tx) => reserveInTransaction(request, tx));
}

async function reserveInTransaction(request: ReserveRequest, tx: Transaction) {
  await repository.lockUser(tx, request.userId);

  const key = reserveKey(request.generationId);

  if (await repository.findByKey(key, tx)) return;
  if (await repository.reservationCancelled(tx, request.generationId)) {
    throw conflict("This generation was not funded. Submit it again.");
  }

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
}

/** End a generation's hold once, for its exact amount; a second settlement of either kind is a no-op. */
async function settle(generationId: string, type: Settlement, tx?: Transaction): Promise<void> {
  const hold = await repository.findByKey(reserveKey(generationId), tx);

  if (!hold) return;

  await repository.insertEntry(
    {
      userId: hold.userId,
      generationId,
      type,
      amountMicros: hold.amountMicros,
      idempotencyKey: settleKey(generationId),
    },
    tx,
  );
}

/** Spend a succeeded generation's hold. */
export async function capture(generationId: string, tx?: Transaction): Promise<void> {
  await settle(generationId, "capture", tx);
}

/** Return a failed generation's hold to the available balance. */
export async function release(generationId: string, tx?: Transaction): Promise<void> {
  await settle(generationId, "release", tx);
}

/** Recover a missed webhook using the same locked settlement as a browser confirmation. */
export async function recoverCheckouts(signal: AbortSignal) {
  const pending = await repository.claimPendingCheckouts();

  for (const checkout of pending) {
    if (signal.aborted) return;

    const { transactionId, userId, amountCents } = checkout;
    try {
      const payment = await paddle.completedCheckout(transactionId);
      if (!payment) continue;

      if (payment.userId !== userId || payment.amountCents !== amountCents) {
        logger.error({ transactionId }, "Checkout terms mismatch");
        continue;
      }

      await transaction((tx) => reconcilePayment(payment, tx));
    } catch (error) {
      logger.warn({ err: error, transactionId }, "Checkout recovery will retry");
    }
  }
}

export async function auditLedger() {
  const report = await repository.auditSettlements();
  if (report.mismatches || report.overdue) {
    logger.error(report, "Ledger entries require review");
  } else {
    logger.info(report, "Ledger audit completed");
  }
}
