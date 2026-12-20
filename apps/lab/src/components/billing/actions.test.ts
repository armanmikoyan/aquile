// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EngineTransaction } from "./types";

const engineSendMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/engine/data", () => ({ engineSend: engineSendMock }));

import { loadTransactionPage } from "./actions";

function transaction(id: string): EngineTransaction {
  return {
    id,
    generationId: null,
    type: "top_up",
    amountMicros: 25_000_000,
    createdAt: "2026-11-26T09:00:00.000Z",
  };
}

describe("loadTransactionPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads one older page of ten transactions", async () => {
    engineSendMock.mockResolvedValue({
      ok: true,
      data: {
        transactions: [transaction("txn_1")],
        nextCursor: "txn_1",
        summary: { todayMicros: 0, monthMicros: 0, allTimeMicros: 25_000_000 },
      },
    });

    const result = await loadTransactionPage("cursor-1");

    expect(engineSendMock).toHaveBeenCalledWith("/api/v1/billing/transactions?limit=10&cursor=cursor-1", {});
    expect(result).toEqual({
      ok: true,
      transactions: [expect.objectContaining({ id: "txn_1", title: "Balance top-up", amount: "+$25.00" })],
      nextCursor: "txn_1",
    });
  });

  it("passes the engine's failure through", async () => {
    engineSendMock.mockResolvedValue({ ok: false, status: 401, message: "Unauthorized." });

    await expect(loadTransactionPage("cursor-1")).resolves.toEqual({
      ok: false,
      status: 401,
      message: "Unauthorized.",
    });
  });
});
