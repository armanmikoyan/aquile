import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LedgerEntry } from "./types";

const repositoryMock = vi.hoisted(() => ({
  lockUser: vi.fn(),
  getBalance: vi.fn(),
  findByKey: vi.fn(),
  insertEntry: vi.fn(),
  listForUser: vi.fn(),
  insertPayment: vi.fn(),
  upsertPayment: vi.fn(),
  markPaymentCredited: vi.fn(),
  markPaymentRefunded: vi.fn(),
  findCustomerId: vi.fn(),
  recordWebhookEvent: vi.fn(),
  getUsageSummary: vi.fn(),
}));

const paddleMock = vi.hoisted(() => ({
  createCheckout: vi.fn(),
  createCustomer: vi.fn(),
  verifyWebhook: vi.fn(),
  completedPayment: vi.fn(),
  approvedReversal: vi.fn(),
  completedCheckout: vi.fn(),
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
  raw: { eventType: "transaction.completed" },
};

describe("billing service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    repositoryMock.findByKey.mockResolvedValue(null);
    repositoryMock.getBalance.mockResolvedValue({ availableMicros: 1_000_000, reservedMicros: 0, currency: "USD" });
    repositoryMock.insertPayment.mockResolvedValue(null);
    repositoryMock.upsertPayment.mockResolvedValue(undefined);
    repositoryMock.markPaymentCredited.mockResolvedValue(null);
    repositoryMock.markPaymentRefunded.mockResolvedValue(null);
    repositoryMock.findCustomerId.mockResolvedValue(null);
    repositoryMock.recordWebhookEvent.mockResolvedValue(true);
    repositoryMock.getUsageSummary.mockResolvedValue({ todayMicros: 0, monthMicros: 0, allTimeMicros: 0 });
    usersMock.getById.mockResolvedValue({ id: USER, email: "user@example.com" });
    paddleMock.createCustomer.mockResolvedValue("ctm_new");
    paddleMock.approvedReversal.mockReturnValue(null);
  });

  describe("reserve", () => {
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

      const result = await service.createTopUp(USER, 500);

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
        raw: null,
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

    it("still returns the checkout when the payment row cannot be saved", async () => {
      paddleMock.createCheckout.mockResolvedValue({
        transactionId: "txn_1",
        checkoutUrl: "https://checkout.paddle.test/txn_1",
        feeCents: 46,
      });
      repositoryMock.insertPayment.mockRejectedValue(new Error("database down"));

      await expect(service.createTopUp(USER, 500)).resolves.toEqual({
        transactionId: "txn_1",
        checkoutUrl: "https://checkout.paddle.test/txn_1",
        feeCents: 46,
      });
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
      repositoryMock.markPaymentCredited.mockResolvedValue({ userId: USER, amountMicros: 5_000_000 });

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
      expect(repositoryMock.markPaymentCredited).toHaveBeenCalledWith("txn_1", tx);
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
      repositoryMock.markPaymentCredited.mockResolvedValue(null);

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

    it("reverses an approved refund exactly once", async () => {
      paddleMock.verifyWebhook.mockResolvedValue({
        eventId: "evt_2",
        eventType: "adjustment.updated",
        occurredAt: "2026-12-14T10:05:00.000Z",
      });
      paddleMock.completedPayment.mockReturnValue(null);
      paddleMock.approvedReversal.mockReturnValue({
        adjustmentId: "adj_1",
        transactionId: "txn_1",
        raw: {},
      });
      repositoryMock.markPaymentRefunded.mockResolvedValue({
        userId: USER,
        amountMicros: 5_000_000,
        credited: true,
      });

      await service.handlePaddleWebhook("{}", "signature");

      expect(repositoryMock.markPaymentRefunded).toHaveBeenCalledWith("txn_1", tx);
      expect(repositoryMock.insertEntry).toHaveBeenCalledWith(
        {
          userId: USER,
          generationId: null,
          type: "top_up_reversal",
          amountMicros: 5_000_000,
          idempotencyKey: "top-up-reversal:paddle:txn_1",
        },
        tx,
      );
    });

    it("marks an uncredited payment refunded without writing a reversal entry", async () => {
      paddleMock.verifyWebhook.mockResolvedValue({
        eventId: "evt_3",
        eventType: "adjustment.created",
        occurredAt: "2026-12-14T10:05:00.000Z",
      });
      paddleMock.completedPayment.mockReturnValue(null);
      paddleMock.approvedReversal.mockReturnValue({ adjustmentId: "adj_1", transactionId: "txn_1", raw: {} });
      repositoryMock.markPaymentRefunded.mockResolvedValue({
        userId: USER,
        amountMicros: 5_000_000,
        credited: false,
      });

      await service.handlePaddleWebhook("{}", "signature");

      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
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

  describe("confirmTopUp", () => {
    it("verifies a completed checkout with Paddle, credits it once and returns the new balance", async () => {
      paddleMock.completedCheckout.mockResolvedValue(completedPayment);
      repositoryMock.markPaymentCredited.mockResolvedValue({ userId: USER, amountMicros: 5_000_000 });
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
      expect(repositoryMock.markPaymentCredited).toHaveBeenCalledWith("txn_1", tx);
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
      repositoryMock.markPaymentCredited.mockResolvedValue(null);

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

      expect(repositoryMock.findByKey).toHaveBeenCalledWith(`reserve:${GENERATION}`);
      expect(repositoryMock.insertEntry).toHaveBeenCalledWith({
        userId: USER,
        generationId: GENERATION,
        type,
        amountMicros: 510_000,
        idempotencyKey: `settle:${GENERATION}`,
      });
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
