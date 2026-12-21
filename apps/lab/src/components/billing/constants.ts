import {
  DownloadSimpleIcon as ArrowDownToLine,
  CoinsIcon as Coins,
  FilmStripIcon as Film,
  ImageIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon as LucideIcon } from "@phosphor-icons/react";
import type { EngineTransactionType, TransactionDisplay, UsageTransactionKind } from "./types";

export const TRANSACTION_DISPLAY: Record<EngineTransactionType, TransactionDisplay> = {
  top_up: { kind: "top-up", title: "Balance top-up", status: "Paid", sign: "+" },
  reserve: { kind: "video", title: "Temporary generation hold", status: "Not a charge", sign: "" },
  capture: { kind: "video", title: "Generation charge", status: "Completed", sign: "−" },
  release: { kind: "refund", title: "Released hold", status: "Not charged", sign: "" },
  refund: { kind: "refund", title: "Generation refund", status: "Refunded", sign: "+" },
  top_up_reversal: { kind: "refund", title: "Top-up refund", status: "Refunded", sign: "−" },
};

export const TRANSACTION_DATE_LOCALE = "en-US";

export const TRANSACTION_ICONS: Record<UsageTransactionKind, LucideIcon> = {
  video: Film,
  image: ImageIcon,
  "top-up": Coins,
  refund: ArrowDownToLine,
};

export const BILLING_COPY = {
  title: "Billing",
  description: "One balance for every model. No subscription, no expiry, no seat minimum.",
  addFunds: "Add funds",
  retry: "Try again",
  balance: {
    title: "Balance",
    unavailable: "Your balance is unavailable right now.",
    description: "Prepaid USD balance for every image and video model.",
    label: "Available balance",
    reservedLabel: "Reserved for generations",
    reservedNote: "Held while a generation runs",
    tag: "PAYG",
    currency: "USD",
    note: "Never expires",
  },
  usage: {
    title: "Usage",
    description: "Every charge, top-up and refund on your balance, newest first.",
    empty: "No transactions yet.",
    unavailable: "Spending and transaction history are unavailable right now.",
    generation: "Generation",
    account: "Account balance",
    loadMore: "See more",
    loadingMore: "Loading...",
    loadMoreError: "Could not load more transactions. Try again.",
    spending: "Spending",
    spendingDescription: "Generation charges paid from your balance.",
    today: "Spent today",
    month: "Spent this month",
    allTime: "All-time spend",
  },
  footer: {
    note: "All prices in USD. Your next charge is only when you top up.",
    usage: "Transaction history",
    help: "Billing help",
    tax: "Tax information",
  },
};
