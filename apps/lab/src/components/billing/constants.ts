import {
  DownloadSimpleIcon as ArrowDownToLine,
  CoinsIcon as Coins,
  FilmStripIcon as Film,
  ImageIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon as LucideIcon } from "@phosphor-icons/react";
import type { EngineTransactionType, TransactionDisplay, UsageTransactionKind } from "./types";

export const TRANSACTION_DISPLAY: Record<EngineTransactionType, TransactionDisplay> = {
  top_up: { kind: "top-up", title: "Balance top-up", status: "Paid", credit: true },
  reserve: { kind: "video", title: "Generation hold", status: "Held", credit: false },
  capture: { kind: "video", title: "Generation charge", status: "Completed", credit: false },
  release: { kind: "refund", title: "Released hold", status: "Released", credit: true },
  refund: { kind: "refund", title: "Generation refund", status: "Refunded", credit: true },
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
  balance: {
    label: "Available balance",
    tag: "PAYG",
    currency: "USD",
    note: "Never expires",
  },
  payment: {
    title: "Payment method",
    description: "Charged when you add funds",
    network: "Paddle",
    processor: "Secure checkout",
    note: "Cards and wallets are handled on Paddle. Your card details never reach our servers.",
  },
  receipts: {
    download: "Download all",
    history: "View full transaction history",
  },
  usage: {
    title: "Usage",
    description: "Every charge, top-up and refund on your balance, newest first.",
    empty: "No transactions yet.",
    generation: "Generation",
    account: "Account balance",
  },
  low: {
    title: "Running low?",
    description: "Add funds whenever you need them. Your balance never expires.",
    action: "See top-up options",
  },
  footer: {
    note: "All prices in USD. Your next charge is only when you top up.",
    help: "Billing help",
    tax: "Tax information",
  },
};
