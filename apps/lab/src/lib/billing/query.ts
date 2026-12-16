import { ENGINE_PATHS } from "@/lib/engine/constants";

export const TRANSACTIONS_PAGE_SIZE = 10;

export function transactionsPath(cursor: string | null = null): string {
  const params = new URLSearchParams({ limit: String(TRANSACTIONS_PAGE_SIZE) });

  if (cursor) params.set("cursor", cursor);

  return `${ENGINE_PATHS.transactions}?${params.toString()}`;
}
