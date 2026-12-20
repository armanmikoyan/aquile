// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { EngineTransaction } from "./types";
import { toTransaction } from "./utils";

const charge: EngineTransaction = {
  id: "txn_1",
  generationId: "gen_123456789",
  type: "capture",
  amountMicros: 1_250_000,
  createdAt: "2026-03-14T12:00:00.000Z",
};

describe("toTransaction", () => {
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
