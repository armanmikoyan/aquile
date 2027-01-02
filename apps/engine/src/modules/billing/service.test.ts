import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LedgerEntry, PaymentReversal, PaymentState } from "./types";

const repositoryMock = vi.hoisted(() => ({
  lockUser: vi.fn(),
  cancelReservation: vi.fn(),
  reservationCancelled: vi.fn(),
  getBalance: vi.fn(),
  topUpStatus: vi.fn(),
  findByKey: vi.fn(),
  insertEntry: vi.fn(),
  listForUser: vi.fn(),
  insertPayment: vi.fn(),
  upsertPayment: vi.fn(),
  lockPayment: vi.fn(),
  hasPayment: vi.fn(),
  recordAdjustment: vi.fn(),
  listAdjustments: vi.fn(),
  lockConfirmedPayment: vi.fn(),
  claimPayment: vi.fn(),
  findCustomerId: vi.fn(),
  recordWebhookEvent: vi.fn(),
  getUsageSummary: vi.fn(),
}));

const paddleMock = vi.hoisted(() => ({
  createCheckout: vi.fn(),
  createCustomer: vi.fn(),
  verifyWebhook: vi.fn(),
  completedPayment: vi.fn(),
  unrelatedCompletion: vi.fn(),
  approvedReversal: vi.fn(),
  completedCheckout: vi.fn(),
  storedPaymentLines: vi.fn(),
}));

const usersMock = vi.hoisted(() => ({ getById: vi.fn() }));

const tx = vi.hoisted(() => ({ query: vi.fn() }));

vi.mock("./repository", () => repositoryMock);
vi.mock("./providers/paddle", () => paddleMock);
vi.mock("@/modules/users", () => ({ users: usersMock }));
vi.mock("@/infra/database", () => ({ transaction: async (work: (scope: unknown) => unknown) => work(tx) }));
vi.mock("@/infra/logger", () => ({ logger: { warn: vi.fn(), error: vi.fn() } }));

import * as service from "./service";

const USER = "11111111-1111-4111-8111-111111111111";
const GENERATION = "99999999-9999-4999-8999-999999999999";

const hold: LedgerEntry = {
  id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
  userId: USER,
  generationId: GENERATION,
  type: "reserve",
  amountMicros: 510_000,
  idempotencyKey: `reserve:${GENERATION}`,
  createdAt: "2026-11-26T09:00:00.000Z",
};

const completedPayment = {
  transactionId: "txn_1",
  userId: USER,
  customerId: "ctm_1",
  amountCents: 500,
  lines: { principalId: "balance", feeId: "fee", principalSubtotalCents: 500 },
  adjustments: [],
  raw: { eventType: "transaction.completed" },
};

const uncredited = {
  userId: USER,
  amountCents: 500,
  reversedCents: 0,
  revision: 0,
  credited: false,
  raw: completedPayment.raw,
};

function adjustment(
  adjustmentId: string,
  subtotalCents: number,
  action: PaymentReversal["action"] = "refund",
): PaymentReversal {
  return {
    adjustmentId,
    transactionId: "txn_1",
    action,
    reversed: false,
    items: [{ itemId: "balance", subtotalCents }],
  };
}

describe("billing service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    repositoryMock.findByKey.mockResolvedValue(null);
    repositoryMock.getBalance.mockResolvedValue({ availableMicros: 1_000_000, reservedMicros: 0, currency: "USD" });
    repositoryMock.insertPayment.mockResolvedValue(null);
    repositoryMock.upsertPayment.mockResolvedValue(undefined);
    repositoryMock.lockConfirmedPayment.mockResolvedValue(uncredited);
    repositoryMock.listAdjustments.mockResolvedValue([]);
    repositoryMock.insertEntry.mockResolvedValue({ id: "entry" });
    repositoryMock.findCustomerId.mockResolvedValue(null);
    repositoryMock.recordWebhookEvent.mockResolvedValue(true);
    repositoryMock.getUsageSummary.mockResolvedValue({ todayMicros: 0, monthMicros: 0, allTimeMicros: 0 });
    usersMock.getById.mockResolvedValue({ id: USER, email: "user@example.com" });
    paddleMock.createCustomer.mockResolvedValue("ctm_new");
    paddleMock.approvedReversal.mockReturnValue(null);
    paddleMock.storedPaymentLines.mockReturnValue(completedPayment.lines);
  });

  it("reports only a posted credit as funded without contacting Paddle", async () => {
    repositoryMock.topUpStatus
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce("pending")
      .mockResolvedValueOnce("refunded")
      .mockResolvedValueOnce("credited");
    await expect(service.getTopUp(USER, "txn")).rejects.toMatchObject({ status: 404 });
    expect(repositoryMock.topUpStatus).toHaveBeenCalledWith(USER, "txn");
    expect(await service.getTopUp(USER, "txn")).toEqual({ status: "pending" });
    expect(await service.getTopUp(USER, "txn")).toEqual({ status: "refunded" });
    expect(await service.getTopUp(USER, "txn")).toMatchObject({
      status: "credited",
      balance: { availableMicros: 1000000 },
    });
    expect(repositoryMock.getBalance).toHaveBeenCalledOnce();
    expect(paddleMock.completedCheckout).not.toHaveBeenCalled();
  });

  describe("reserve", () => {
    it("fences late holds when recovery claims an abandoned admission", async () => {
      await expect(service.cancelIfUnfunded(USER, GENERATION)).resolves.toBe(true);
      expect(repositoryMock.lockUser).toHaveBeenCalledWith(tx, USER);
      expect(repositoryMock.cancelReservation).toHaveBeenCalledWith(tx, GENERATION);
      repositoryMock.reservationCancelled.mockResolvedValue(true);
      await expect(
        service.reserve({ userId: USER, generationId: GENERATION, amountMicros: 510_000 }),
      ).rejects.toMatchObject({ status: 409 });
      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
    });

    it("never cancels an existing reservation", async () => {
      repositoryMock.findByKey.mockResolvedValue(hold);
      await expect(service.cancelIfUnfunded(USER, GENERATION)).resolves.toBe(false);
      expect(repositoryMock.cancelReservation).not.toHaveBeenCalled();
    });

    it("locks the user, checks the balance and holds the exact amount", async () => {
      await service.reserve({ userId: USER, generationId: GENERATION, amountMicros: 510_000 });

      expect(repositoryMock.lockUser).toHaveBeenCalledWith(tx, USER);
      expect(repositoryMock.getBalance).toHaveBeenCalledWith(USER, tx);
      expect(repositoryMock.insertEntry).toHaveBeenCalledWith(
        {
          userId: USER,
          generationId: GENERATION,
          type: "reserve",
          amountMicros: 510_000,
          idempotencyKey: hold.idempotencyKey,
        },
        tx,
      );
    });

    it("answers 402 and writes nothing when the balance is too low", async () => {
      repositoryMock.getBalance.mockResolvedValue({ availableMicros: 500_000, reservedMicros: 0, currency: "USD" });

      await expect(
        service.reserve({ userId: USER, generationId: GENERATION, amountMicros: 510_000 }),
      ).rejects.toMatchObject({ status: 402 });
      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
    });

    it("holds a generation only once", async () => {
      repositoryMock.findByKey.mockResolvedValue(hold);

      await service.reserve({ userId: USER, generationId: GENERATION, amountMicros: 510_000 });

      expect(repositoryMock.getBalance).not.toHaveBeenCalled();
      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
    });

    it("holds nothing for a free generation", async () => {
      await service.reserve({ userId: USER, generationId: GENERATION, amountMicros: 0 });

      expect(repositoryMock.lockUser).not.toHaveBeenCalled();
    });
  });

  describe("topUp", () => {
    it("credits a payment under its reference and returns the new balance", async () => {
      const balance = await service.topUp({ userId: USER, amountMicros: 5_000_000, reference: "order-1" });

      expect(repositoryMock.insertEntry).toHaveBeenCalledWith({
        userId: USER,
        generationId: null,
        type: "top_up",
        amountMicros: 5_000_000,
        idempotencyKey: "top-up:order-1",
      });
      expect(balance).toEqual({ availableMicros: 1_000_000, reservedMicros: 0, currency: "USD" });
    });
  });

  describe("createTopUp", () => {
    it("opens a checkout and records it before the payer pays", async () => {
      paddleMock.createCheckout.mockResolvedValue({
        transactionId: "txn_1",
        checkoutUrl: "https://checkout.paddle.test/txn_1",
        feeCents: 46,
      });

      const [result, duplicate] = await Promise.all([service.createTopUp(USER, 500), service.createTopUp(USER, 500)]);
      expect(duplicate).toEqual(result);
      expect(paddleMock.createCheckout).toHaveBeenCalledTimes(1);

      expect(paddleMock.createCustomer).toHaveBeenCalledWith({ userId: USER, email: "user@example.com" });
      expect(paddleMock.createCheckout).toHaveBeenCalledWith({
        userId: USER,
        amountCents: 500,
        customerId: "ctm_new",
      });
      expect(repositoryMock.insertPayment).toHaveBeenCalledWith({
        userId: USER,
        provider: "paddle",
        providerTransactionId: "txn_1",
        providerCustomerId: "ctm_new",
        status: "created",
        amountMicros: 5_000_000,
        amountCents: 500,
        currency: "USD",
        checkoutUrl: "https://checkout.paddle.test/txn_1",
        raw: { feeVersion: 1, feeCents: 46 },
      });
      expect(result).toEqual({
        transactionId: "txn_1",
        checkoutUrl: "https://checkout.paddle.test/txn_1",
        feeCents: 46,
      });
    });

    it("reuses the Paddle customer already linked to the user", async () => {
      repositoryMock.findCustomerId.mockResolvedValue("ctm_existing");
      paddleMock.createCheckout.mockResolvedValue({
        transactionId: "txn_1",
        checkoutUrl: "https://checkout.paddle.test/txn_1",
        feeCents: 46,
      });

      await service.createTopUp(USER, 500);

      expect(usersMock.getById).not.toHaveBeenCalled();
      expect(paddleMock.createCustomer).not.toHaveBeenCalled();
      expect(paddleMock.createCheckout).toHaveBeenCalledWith({
        userId: USER,
        amountCents: 500,
        customerId: "ctm_existing",
      });
    });

    it("withholds the checkout when the payment row cannot be saved", async () => {
      paddleMock.createCheckout.mockResolvedValue({
        transactionId: "txn_1",
        checkoutUrl: "https://checkout.paddle.test/txn_1",
        feeCents: 46,
      });
      repositoryMock.insertPayment.mockRejectedValue(new Error("database down"));

      await expect(service.createTopUp(USER, 500)).rejects.toMatchObject({ status: 503 });
    });
  });

  describe("handlePaddleWebhook", () => {
    it("records and credits a completed payment once", async () => {
      paddleMock.verifyWebhook.mockResolvedValue({
        eventId: "evt_1",
        eventType: "transaction.completed",
        occurredAt: "2026-12-14T10:00:00.000Z",
      });
      paddleMock.completedPayment.mockReturnValue(completedPayment);

      await service.handlePaddleWebhook("{}", "signature");

      expect(paddleMock.verifyWebhook).toHaveBeenCalledWith("{}", "signature");
      expect(repositoryMock.recordWebhookEvent).toHaveBeenCalledWith(
        "evt_1",
        "transaction.completed",
        "2026-12-14T10:00:00.000Z",
        tx,
      );
      expect(repositoryMock.upsertPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: USER,
          providerTransactionId: "txn_1",
          providerCustomerId: "ctm_1",
          status: "completed",
          amountMicros: 5_000_000,
          amountCents: 500,
        }),
        tx,
      );
      expect(repositoryMock.lockPayment).toHaveBeenCalledWith("txn_1", tx);
      expect(repositoryMock.claimPayment).toHaveBeenCalledWith("txn_1", 0, 0, tx);
      expect(repositoryMock.insertEntry).toHaveBeenCalledWith(
        {
          userId: USER,
          generationId: null,
          type: "top_up",
          amountMicros: 5_000_000,
          idempotencyKey: "top-up:paddle:txn_1",
        },
        tx,
      );
    });

    it("does not credit a replayed delivery", async () => {
      paddleMock.verifyWebhook.mockResolvedValue({
        eventId: "evt_1",
        eventType: "transaction.completed",
        occurredAt: "2026-12-14T10:00:00.000Z",
      });
      paddleMock.completedPayment.mockReturnValue(completedPayment);
      repositoryMock.lockConfirmedPayment.mockResolvedValue({ ...uncredited, credited: true });

      await service.handlePaddleWebhook("{}", "signature");

      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
    });

    it("skips a webhook event id that was already processed", async () => {
      paddleMock.verifyWebhook.mockResolvedValue({
        eventId: "evt_1",
        eventType: "transaction.completed",
        occurredAt: "2026-12-14T10:00:00.000Z",
      });
      paddleMock.completedPayment.mockReturnValue(completedPayment);
      repositoryMock.recordWebhookEvent.mockResolvedValue(false);

      await service.handlePaddleWebhook("{}", "signature");

      expect(repositoryMock.upsertPayment).not.toHaveBeenCalled();
      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
    });

    it("does not acknowledge or claim an unverifiable signed completion", async () => {
      paddleMock.verifyWebhook.mockResolvedValue({
        eventId: "evt_bad",
        eventType: "transaction.completed",
        data: { id: "txn_1" },
      });
      paddleMock.completedPayment.mockReturnValue(null);
      await expect(service.handlePaddleWebhook("{}", "signature")).rejects.toMatchObject({ status: 502 });
      expect(repositoryMock.recordWebhookEvent).not.toHaveBeenCalled();
      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
    });

    it("ignores a different product only when the transaction isn't one of our checkouts", async () => {
      paddleMock.verifyWebhook.mockResolvedValue({
        eventId: "evt_other",
        eventType: "transaction.completed",
        data: { id: "txn_1" },
      });
      paddleMock.unrelatedCompletion.mockReturnValue(true);
      repositoryMock.hasPayment.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
      await expect(service.handlePaddleWebhook("{}", "signature")).resolves.toBeUndefined();
      await expect(service.handlePaddleWebhook("{}", "signature")).rejects.toMatchObject({ status: 502 });
      expect(repositoryMock.recordWebhookEvent).not.toHaveBeenCalled();
    });

    it("propagates a failed ledger write to roll back both payment and event claims", async () => {
      paddleMock.verifyWebhook.mockResolvedValue({ eventId: "evt_1", eventType: "transaction.completed" });
      paddleMock.completedPayment.mockReturnValue(completedPayment);
      repositoryMock.insertEntry.mockResolvedValue(null);
      await expect(service.handlePaddleWebhook("{}", "signature")).rejects.toThrow("without its payment claim");
      expect(repositoryMock.claimPayment).toHaveBeenCalledWith("txn_1", 0, 0, tx);
    });

    it("rejects a delivery that cannot be verified", async () => {
      paddleMock.verifyWebhook.mockRejectedValue(new Error("bad signature"));

      await expect(service.handlePaddleWebhook("{}", "signature")).rejects.toMatchObject({ status: 400 });
      expect(repositoryMock.upsertPayment).not.toHaveBeenCalled();
    });

    it("ignores an event it does not credit", async () => {
      paddleMock.verifyWebhook.mockResolvedValue({
        eventId: "evt_4",
        eventType: "transaction.created",
        occurredAt: "2026-12-14T10:00:00.000Z",
      });
      paddleMock.completedPayment.mockReturnValue(null);

      await service.handlePaddleWebhook("{}", "signature");

      expect(repositoryMock.upsertPayment).not.toHaveBeenCalled();
      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
    });
  });

  describe("Paddle state ordering", () => {
    let state: PaymentState | null;

    beforeEach(() => {
      state = null;
      const events = new Set<string>();
      const adjustments = new Map<string, PaymentReversal>();
      repositoryMock.recordWebhookEvent.mockImplementation((id: string) => {
        if (events.has(id)) return false;
        events.add(id);
        return true;
      });
      repositoryMock.upsertPayment.mockImplementation(() => {
        state ??= { ...uncredited };
      });
      repositoryMock.lockConfirmedPayment.mockImplementation(() => state);
      repositoryMock.recordAdjustment.mockImplementation((value: PaymentReversal) => {
        if (!adjustments.get(value.adjustmentId)?.reversed) adjustments.set(value.adjustmentId, value);
      });
      repositoryMock.listAdjustments.mockImplementation(() => [...adjustments.values()]);
      repositoryMock.claimPayment.mockImplementation((_: string, revision: number, reversedCents: number) => {
        if (!state || revision !== state.revision) throw new Error("Stale claim");
        state = {
          ...state,
          revision: revision + 1,
          reversedCents,
          credited: state.credited || reversedCents < state.amountCents,
        };
      });
    });

    async function deliver(eventId: string, reversal?: PaymentReversal) {
      paddleMock.verifyWebhook.mockResolvedValue({
        eventId,
        eventType: reversal ? "adjustment.updated" : "transaction.completed",
      });
      paddleMock.completedPayment.mockReturnValue(reversal ? null : completedPayment);
      paddleMock.approvedReversal.mockReturnValue(reversal ?? null);
      await service.handlePaddleWebhook("{}", "signature");
    }

    function ledger() {
      return repositoryMock.insertEntry.mock.calls.map(([entry]) =>
        entry.type === "top_up" ? entry.amountMicros : -entry.amountMicros,
      );
    }

    it("persists an unmatched partial, deduplicates event and adjustment IDs and caps sequential debits", async () => {
      const first = adjustment("adj_1", 150);
      first.items.push({ itemId: "fee", subtotalCents: 46 });
      await deliver("early", first);
      expect(repositoryMock.recordAdjustment).toHaveBeenCalledWith(first, tx);
      expect(ledger()).toEqual([]);
      await deliver("completion");
      await deliver("early", first);
      await deliver("same_adjustment", first);
      await deliver("second", adjustment("adj_2", 200));
      await deliver("third", adjustment("adj_3", 200));
      await deliver("completion_again");
      expect(ledger()).toEqual([5_000_000, -1_500_000, -2_000_000, -1_500_000]);
      const keys = repositoryMock.insertEntry.mock.calls.map(([row]) => row.idempotencyKey);
      expect(new Set(keys).size).toBe(keys.length);
      expect(state?.reversedCents).toBe(500);
    });

    it("keeps refunds when a chargeback is undone and ignores late approvals and duplicate undo notifications", async () => {
      const dispute = adjustment("cb", 500, "chargeback");
      await deliver("completed");
      await deliver("refund", adjustment("ref", 100));
      await deliver("chargeback", dispute);
      await deliver("reversed", { ...dispute, reversed: true });
      await deliver("late_approved", dispute);
      await deliver("undo", adjustment("cb_undo", 500, "chargeback_reverse"));
      await deliver("undo_again", adjustment("cb_undo", 500, "chargeback_reverse"));
      expect(ledger()).toEqual([5_000_000, -1_000_000, -4_000_000, 4_000_000]);
      expect(state?.reversedCents).toBe(100);
    });

    it("does not create credit when chargeback_reverse arrives first", async () => {
      await deliver("undo", adjustment("undo", 300, "chargeback_reverse"));
      await deliver("completed");
      await deliver("chargeback", adjustment("cb", 300, "chargeback"));
      expect(ledger()).toEqual([5_000_000]);
    });

    it("restores a chargeback that arrived before confirmation, without crediting a refunded payment", async () => {
      const dispute = adjustment("dispute", 500, "chargeback");
      paddleMock.completedCheckout.mockResolvedValue({ ...completedPayment, adjustments: [dispute] });
      await expect(service.confirmTopUp(USER, "txn_1")).rejects.toMatchObject({ status: 410 });
      await deliver("completed");
      expect(ledger()).toEqual([]);
      await deliver("undo", adjustment("undo", 500, "chargeback_reverse"));
      await deliver("late", dispute);
      expect(ledger()).toEqual([5_000_000]);
    });

    it("does not unfreeze or debit a legacy full refund on replay", async () => {
      state = { ...uncredited, reversedCents: 500, credited: true };
      await deliver("old_completion");
      await deliver("old_refund", adjustment("old", 500));
      paddleMock.completedCheckout.mockResolvedValue(completedPayment);
      await expect(service.confirmTopUp(USER, "txn_1")).rejects.toMatchObject({ status: 410 });
      expect(repositoryMock.claimPayment).not.toHaveBeenCalled();
      expect(ledger()).toEqual([]);
    });
  });

  describe("confirmTopUp", () => {
    it("reports a full refund as gone, not pending, after recording the adjustment", async () => {
      const refund = adjustment("adj_refund", 500);
      paddleMock.completedCheckout.mockResolvedValue({ ...completedPayment, adjustments: [refund] });
      repositoryMock.listAdjustments.mockResolvedValue([refund]);

      await expect(service.confirmTopUp(USER, "txn_1")).rejects.toMatchObject({
        status: 410,
        message: "This payment has been refunded or charged back.",
      });
      expect(repositoryMock.recordAdjustment).toHaveBeenCalledWith(refund, tx);
      expect(repositoryMock.claimPayment).toHaveBeenCalledWith("txn_1", 0, 500, tx);
      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
      expect(repositoryMock.getBalance).not.toHaveBeenCalled();
    });

    it("verifies a completed checkout with Paddle, credits it once and returns the new balance", async () => {
      paddleMock.completedCheckout.mockResolvedValue(completedPayment);
      repositoryMock.getBalance.mockResolvedValue({ availableMicros: 6_000_000, reservedMicros: 0, currency: "USD" });

      await expect(service.confirmTopUp(USER, "txn_1")).resolves.toEqual({
        availableMicros: 6_000_000,
        reservedMicros: 0,
        currency: "USD",
      });

      expect(paddleMock.completedCheckout).toHaveBeenCalledWith("txn_1");
      expect(repositoryMock.upsertPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: USER,
          providerTransactionId: "txn_1",
          status: "completed",
          amountCents: 500,
        }),
        tx,
      );
      expect(repositoryMock.claimPayment).toHaveBeenCalledWith("txn_1", 0, 0, tx);
      expect(repositoryMock.insertEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: USER,
          type: "top_up",
          amountMicros: 5_000_000,
          idempotencyKey: "top-up:paddle:txn_1",
        }),
        tx,
      );
      expect(repositoryMock.getBalance).toHaveBeenCalledWith(USER, tx);
    });

    it("returns the current balance without crediting twice when the webhook already credited it", async () => {
      paddleMock.completedCheckout.mockResolvedValue(completedPayment);
      repositoryMock.lockConfirmedPayment.mockResolvedValue({ ...uncredited, credited: true });

      await service.confirmTopUp(USER, "txn_1");

      expect(repositoryMock.upsertPayment).toHaveBeenCalled();
      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
      expect(repositoryMock.getBalance).toHaveBeenCalledWith(USER, tx);
    });

    it("does not write when Paddle says the transaction is not completed yet", async () => {
      paddleMock.completedCheckout.mockResolvedValue(null);

      await expect(service.confirmTopUp(USER, "txn_1")).rejects.toMatchObject({ status: 409 });
      expect(repositoryMock.upsertPayment).not.toHaveBeenCalled();
      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
    });

    it("never credits another user's transaction", async () => {
      paddleMock.completedCheckout.mockResolvedValue(completedPayment);

      await expect(service.confirmTopUp("22222222-2222-4222-8222-222222222222", "txn_1")).rejects.toMatchObject({
        status: 404,
      });
      expect(repositoryMock.upsertPayment).not.toHaveBeenCalled();
      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
    });
  });

  describe("capture and release", () => {
    it.each([
      ["capture" as const, service.capture],
      ["release" as const, service.release],
    ])("%s settles the held amount under one shared key", async (type, settle) => {
      repositoryMock.findByKey.mockResolvedValue(hold);

      await settle(GENERATION);

      expect(repositoryMock.findByKey).toHaveBeenCalledWith(`reserve:${GENERATION}`, undefined);
      expect(repositoryMock.insertEntry).toHaveBeenCalledWith(
        {
          userId: USER,
          generationId: GENERATION,
          type,
          amountMicros: 510_000,
          idempotencyKey: `settle:${GENERATION}`,
        },
        undefined,
      );
    });

    it("settles nothing when nothing was held", async () => {
      await service.capture(GENERATION);

      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
    });
  });

  describe("listTransactions", () => {
    it("returns a cursor-paginated list of transaction views without private fields", async () => {
      const older: LedgerEntry = { ...hold, id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd" };
      repositoryMock.listForUser.mockResolvedValue([hold, older]);

      const page = await service.listTransactions(USER, { limit: 1, cursor: null });

      expect(repositoryMock.listForUser).toHaveBeenCalledWith(USER, 2, null);
      expect(repositoryMock.getUsageSummary).toHaveBeenCalledWith(USER);
      expect(page).toEqual({
        transactions: [
          {
            id: hold.id,
            generationId: hold.generationId,
            type: hold.type,
            amountMicros: hold.amountMicros,
            createdAt: hold.createdAt,
          },
        ],
        nextCursor: hold.id,
        summary: { todayMicros: 0, monthMicros: 0, allTimeMicros: 0 },
      });
    });
  });
});
