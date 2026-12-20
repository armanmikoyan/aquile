import type { UsageTransaction } from "@/components/billing/types";
export const testTransactions: UsageTransaction[] = [
  {
    id: "txn_1",
    kind: "video",
    title: "Generation charge",
    detail: "Video generation, 6s, 1080p",
    date: "Today, 14:32",
    amount: "−$0.51",
    status: "Completed",
  },
  {
    id: "txn_2",
    kind: "top-up",
    title: "Balance top-up",
    detail: "Account balance",
    date: "Oct 27, 09:12",
    amount: "+$25.00",
    status: "Paid",
  },
  {
    id: "txn_3",
    kind: "refund",
    title: "Failed generation refund",
    detail: "Generation, automatic refund",
    date: "Oct 26, 19:03",
    amount: "+$0.51",
    status: "Refunded",
  },
];
