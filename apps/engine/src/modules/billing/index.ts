import * as service from "./service";

/** Balances from an append-only ledger, top-up credits, and the hold, capture and release around each generation. */
export const billing = {
  auditLedger: service.auditLedger,
  recoverCheckouts: service.recoverCheckouts,
  getBalance: service.getBalance,
  topUp: service.topUp,
  reserve: service.reserve,
  cancelIfUnfunded: service.cancelIfUnfunded,
  capture: service.capture,
  release: service.release,
};

export type { Balance, ReserveRequest, TopUpCredit } from "./types";
