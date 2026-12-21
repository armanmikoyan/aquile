import { AsyncLocalStorage } from "node:async_hooks";

type DatabaseTiming = { queries: number; queryMs: number; acquireMs: number };
export const databaseTiming = new AsyncLocalStorage<DatabaseTiming>();

export async function measure<T>(field: "queryMs" | "acquireMs", operation: () => Promise<T>): Promise<T> {
  const stats = databaseTiming.getStore();
  if (!stats) return operation();
  if (field === "queryMs") stats.queries++;
  const start = performance.now();
  try {
    return await operation();
  } finally {
    stats[field] += performance.now() - start;
  }
}
