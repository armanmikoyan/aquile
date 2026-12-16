import type { Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";

const serviceMock = vi.hoisted(() => ({
  confirmTopUp: vi.fn(),
  createTopUp: vi.fn(),
  getBalance: vi.fn(),
  handlePaddleWebhook: vi.fn(),
  listTransactions: vi.fn(),
}));

vi.mock("./service", () => serviceMock);

import { confirmTopUp } from "./controller";

const USER = "11111111-1111-4111-8111-111111111111";
const auth = { userId: USER };

function createResponse() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));

  return { response: { status } as unknown as Response, status, json };
}

describe("billing controller confirmation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requires a signed-in user", async () => {
    const { response } = createResponse();

    await expect(
      confirmTopUp({ params: { transactionId: "txn_1" } } as unknown as Request, response),
    ).rejects.toMatchObject({ status: 401 });
    expect(serviceMock.confirmTopUp).not.toHaveBeenCalled();
  });

  it("rejects an empty transaction id", async () => {
    const { response } = createResponse();

    await expect(
      confirmTopUp({ auth, params: { transactionId: " " } } as unknown as Request, response),
    ).rejects.toMatchObject({ status: 400 });
    expect(serviceMock.confirmTopUp).not.toHaveBeenCalled();
  });

  it("returns the credited balance", async () => {
    serviceMock.confirmTopUp.mockResolvedValue({ availableMicros: 15_000_000, reservedMicros: 0, currency: "USD" });
    const { response, status, json } = createResponse();

    await confirmTopUp({ auth, params: { transactionId: "txn_1" } } as unknown as Request, response);

    expect(serviceMock.confirmTopUp).toHaveBeenCalledWith(USER, "txn_1");
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({
      balance: { availableMicros: 15_000_000, reservedMicros: 0, currency: "USD" },
    });
  });
});
