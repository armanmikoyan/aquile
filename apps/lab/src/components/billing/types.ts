export type UsageTransactionKind = "video" | "image" | "top-up" | "refund";

export type UsageTransaction = {
  id: string;
  kind: UsageTransactionKind;
  title: string;
  detail: string;
  date: string;
  amount: string;
  status: string;
};

export type EngineBalance = {
  availableMicros: number;
  reservedMicros: number;
  currency: string;
};

export type EngineTransactionType = "top_up" | "reserve" | "capture" | "release" | "refund" | "top_up_reversal";

export type EngineTransaction = {
  id: string;
  generationId: string | null;
  type: EngineTransactionType;
  amountMicros: number;
  createdAt: string;
};

export type EngineUsageSummary = {
  todayMicros: number;
  monthMicros: number;
  allTimeMicros: number;
};

export type EngineTransactionPage = {
  transactions: EngineTransaction[];
  nextCursor: string | null;
  summary: EngineUsageSummary;
};

export type UsageSummary = {
  today: number;
  month: number;
  allTime: number;
};

export type TransactionDisplay = Pick<UsageTransaction, "kind" | "title" | "status"> & {
  credit: boolean;
};

export type UsageTransactionRowProps = {
  transaction: UsageTransaction;
};
