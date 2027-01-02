export const TRANSACTION_TYPES = ["top_up", "reserve", "capture", "release", "refund", "top_up_reversal"] as const;

export const CURRENCY = "USD";

export const PAYMENT_PROVIDER = "paddle" as const;

export const PAYMENT_PROVIDERS = [PAYMENT_PROVIDER] as const;

export const PAYMENT_STATUSES = ["created", "completed", "failed", "refunded"] as const;

export const TOP_UP = {
  minDollars: 5,
  maxDollars: 10_000,
} as const;

export const PROCESSING_FEE = {
  version: 1,
  rateBps: 290,
  fixedCents: 30,
} as const;

export const BILLING_ERRORS = {
  insufficientFunds: "Your balance is too low for this generation. Top up and try again.",
  invalidTopUp: "Send { amount } as a whole number of dollars from $5 to $10,000.",
  invalidWebhook: "The payment notification could not be verified.",
  checkoutUnavailable: "Checkout is unavailable right now. Try again in a moment.",
  paymentNotFound: "Payment not found.",
  paymentRefunded: "This payment has been refunded or charged back.",
  paymentPending: "The payment is still being confirmed. Try again in a moment.",
  paymentVerificationFailed: "The payment could not be confirmed right now. Try again in a moment.",
} as const;
