export interface Balance {
  availableMicros: number;
  reservedMicros: number;
  currency: "USD";
}

export type TopUpStatus = { status: "credited"; balance: Balance } | { status: "pending" | "refunded" };
