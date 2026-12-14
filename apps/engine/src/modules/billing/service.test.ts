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
}));

const paddleMock = vi.hoisted(() => ({
  createCheckout: vi.fn(),
  verifyWebhook: vi.fn(),
  completedPayment: vi.fn(),
}));

const tx = vi.hoisted(() => ({ query: vi.fn() }));

vi.mock("./repository", () => repositoryMock);
vi.mock("./providers/paddle", () => paddleMock);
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
      });

      const result = await service.createTopUp(USER, 500);

      expect(paddleMock.createCheckout).toHaveBeenCalledWith({ userId: USER, amountCents: 500 });
      expect(repositoryMock.insertPayment).toHaveBeenCalledWith({
        userId: USER,
        provider: "paddle",
        providerTransactionId: "txn_1",
        providerCustomerId: null,
        status: "created",
        amountMicros: 5_000_000,
        amountCents: 500,
        currency: "USD",
        checkoutUrl: "https://checkout.paddle.test/txn_1",
        raw: null,
      });
      expect(result).toEqual({ checkoutUrl: "https://checkout.paddle.test/txn_1" });
    });

    it("still returns the checkout when the payment row cannot be saved", async () => {
      paddleMock.createCheckout.mockResolvedValue({
        transactionId: "txn_1",
        checkoutUrl: "https://checkout.paddle.test/txn_1",
      });
      repositoryMock.insertPayment.mockRejectedValue(new Error("database down"));

      await expect(service.createTopUp(USER, 500)).resolves.toEqual({
        checkoutUrl: "https://checkout.paddle.test/txn_1",
      });
    });
  });

  describe("handlePaddleWebhook", () => {
    it("records and credits a completed payment once", async () => {
      paddleMock.verifyWebhook.mockResolvedValue({ eventType: "transaction.completed" });
      paddleMock.completedPayment.mockReturnValue(completedPayment);
      repositoryMock.markPaymentCredited.mockResolvedValue({ userId: USER, amountMicros: 5_000_000 });

      await service.handlePaddleWebhook("{}", "signature");

      expect(paddleMock.verifyWebhook).toHaveBeenCalledWith("{}", "signature");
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
      paddleMock.verifyWebhook.mockResolvedValue({ eventType: "transaction.completed" });
      paddleMock.completedPayment.mockReturnValue(completedPayment);
      repositoryMock.markPaymentCredited.mockResolvedValue(null);

      await service.handlePaddleWebhook("{}", "signature");

      expect(repositoryMock.insertEntry).not.toHaveBeenCalled();
    });

    it("rejects a delivery that cannot be verified", async () => {
      paddleMock.verifyWebhook.mockRejectedValue(new Error("bad signature"));

      await expect(service.handlePaddleWebhook("{}", "signature")).rejects.toMatchObject({ status: 400 });
      expect(repositoryMock.upsertPayment).not.toHaveBeenCalled();
    });

    it("ignores an event it does not credit", async () => {
      paddleMock.verifyWebhook.mockResolvedValue({ eventType: "transaction.created" });
      paddleMock.completedPayment.mockReturnValue(null);

      await service.handlePaddleWebhook("{}", "signature");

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
      });
    });
  });
});
