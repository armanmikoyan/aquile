"use server";

import { transactionsPath } from "@/lib/billing/query";
import { engineSend } from "@/lib/engine/data";
import type { EngineTransactionPage, UsageTransaction } from "./types";
import { toTransaction } from "./utils";

export type TransactionPageResult =
  | { ok: true; transactions: UsageTransaction[]; nextCursor: string | null }
  | { ok: false; status: number; message: string };

export async function loadTransactionPage(cursor: string): Promise<TransactionPageResult> {
  const result = await engineSend<EngineTransactionPage>(transactionsPath(cursor), {});

  if (!result.ok) return { ok: false, status: result.status, message: result.message };

  return {
    ok: true,
    transactions: result.data.transactions.map(toTransaction),
    nextCursor: result.data.nextCursor,
  };
}
