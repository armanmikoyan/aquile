// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { EngineTransaction } from "./types";
import { toTransaction, toUsagePage } from "./utils";

const charge: EngineTransaction = {
  id: "txn_1",
  generationId: "gen_123456789",
  type: "capture",
  amountMicros: 1_250_000,
  createdAt: "2026-03-14T12:00:00.000Z",
};

describe("toTransaction", () => {
  it("only debits a captured generation, never the associated hold or release", () => {
    expect(toTransaction({ ...charge, type: "reserve" })).toMatchObject({ amount: "$1.25", status: "Not a charge" });
    expect(toTransaction({ ...charge, type: "release" })).toMatchObject({ amount: "$1.25", status: "Not charged" });
    expect(toTransaction({ ...charge, amountMicros: 1 }).amount).toBe("−$0.000001");
  });

  it("shows a generation charge as a debit", () => {
    expect(toTransaction(charge)).toMatchObject({
      id: "txn_1",
      kind: "video",
      title: "Generation charge",
      detail: "Generation gen_1234",
      status: "Completed",
    });
    expect(toTransaction(charge).amount).toMatch(/^−\$1\.25$/);
  });

  it("shows a top-up as a credit to the account", () => {
    const topUp = toTransaction({ ...charge, generationId: null, type: "top_up", amountMicros: 10_000_000 });

    expect(topUp).toMatchObject({ kind: "top-up", title: "Balance top-up", detail: "Account balance", status: "Paid" });
    expect(topUp.amount).toMatch(/^\+\$10\.00$/);
  });
});

describe("toUsagePage", () => {
  it("distinguishes failed or incomplete reads from a real empty ledger", () => {
    const summary = { todayMicros: 0, monthMicros: 0, allTimeMicros: 0 };
    const empty = { summary, transactions: [], nextCursor: null };
    expect(toUsagePage(null)).toBeNull();
    expect(toUsagePage({ ...empty, summary: { ...summary, todayMicros: NaN } })).toBeNull();
    expect(toUsagePage(empty)).toEqual({
      transactions: [],
      nextCursor: null,
      summary: { today: 0, month: 0, allTime: 0 },
    });
  });
});
