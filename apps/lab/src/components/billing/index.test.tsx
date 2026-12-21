import { fireEvent, render, screen, within } from "@testing-library/react";
import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetLiveBalance, setLiveBalance } from "@/lib/billing/balance-store";
import { testTransactions } from "@/test/fixtures/billing";
import { routerMock } from "@/test/mocks/navigation";

const loadTransactionPageMock = vi.hoisted(() => vi.fn());

vi.mock("./actions", () => ({ loadTransactionPage: loadTransactionPageMock }));

import { BillingPane } from ".";
import { BillingSkeleton, UsageSkeleton } from "./billing-skeleton";
import { UsagePane } from "./usage-pane";

describe("billing pane", () => {
  afterEach(() => {
    resetLiveBalance();
  });

  it("shows the balance and payment method without a duplicate top-up prompt", () => {
    render(<BillingPane balance={10.54} reserved={2.25} />);

    expect(screen.getByText("Available balance")).toBeInTheDocument();
    expect(screen.getByText("$10.54")).toBeInTheDocument();
    expect(screen.getByText("Reserved for generations")).toBeInTheDocument();
    expect(screen.getByText("$2.25")).toBeInTheDocument();
    expect(screen.queryByText("Payment details")).not.toBeInTheDocument();
    expect(screen.queryByText("Paddle")).not.toBeInTheDocument();
    expect(screen.queryByText("Running low?")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add funds" })).toHaveAttribute("href", "/pricing#top-ups");
    expect(screen.getByRole("link", { name: "Transaction history" })).toHaveAttribute("href", "/settings/usage");
    expect(screen.getByRole("link", { name: "Billing help" })).toHaveAttribute("href", "/help");
    expect(screen.getByRole("link", { name: "Tax information" })).toHaveAttribute("href", "/terms#tax");
  });

  it("updates the balance immediately when the live balance changes", () => {
    render(<BillingPane balance={10.54} reserved={2.25} />);

    act(() => setLiveBalance(15.54));

    expect(screen.getByText("$15.54")).toBeInTheDocument();
  });
});

describe("usage pane", () => {
  beforeEach(() => {
    loadTransactionPageMock.mockReset();
  });

  it("offers a retry instead of showing an empty ledger or zero totals after a failed read", () => {
    render(<UsagePane unavailable />);
    expect(screen.getByRole("alert")).toHaveTextContent("transaction history are unavailable");
    expect(screen.queryByText("No transactions yet.")).not.toBeInTheDocument();
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(routerMock.refresh).toHaveBeenCalled();
  });

  it("shows spending totals and the first page of ledger entries with their signed amounts", () => {
    render(<UsagePane transactions={testTransactions} summary={{ today: 0.51, month: 12.4, allTime: 120.75 }} />);

    expect(screen.getByText("Spent today")).toBeInTheDocument();
    expect(screen.getByText("$0.51")).toBeInTheDocument();
    expect(screen.getByText("Spent this month")).toBeInTheDocument();
    expect(screen.getByText("$12.40")).toBeInTheDocument();
    expect(screen.getByText("All-time spend")).toBeInTheDocument();
    expect(screen.getByText("$120.75")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Download all/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /View full transaction history/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "See more" })).not.toBeInTheDocument();

    for (const transaction of testTransactions) {
      expect(screen.getAllByText(transaction.title).length).toBeGreaterThan(0);
    }

    const rows = screen.getAllByText(/^[+−]\$/);
    expect(rows).toHaveLength(testTransactions.length);
  });

  it("loads older transactions a page at a time with See more", async () => {
    const older = { ...testTransactions[0]!, id: "txn_4", title: "Older generation charge" };
    loadTransactionPageMock.mockResolvedValue({ ok: true, transactions: [older], nextCursor: "cursor-2" });

    render(<UsagePane transactions={testTransactions} nextCursor="cursor-1" />);
    fireEvent.click(screen.getByRole("button", { name: "See more" }));

    expect(loadTransactionPageMock).toHaveBeenCalledWith("cursor-1");
    expect(await screen.findByText("Older generation charge")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "See more" })).toBeInTheDocument();
    expect(screen.getAllByText(/^[+−]\$/)).toHaveLength(testTransactions.length + 1);
  });

  it("keeps the retry button available when loading the next page fails", async () => {
    loadTransactionPageMock.mockResolvedValue({ ok: false, status: 500, message: "Engine unavailable." });

    render(<UsagePane transactions={testTransactions} nextCursor="cursor-1" />);
    fireEvent.click(screen.getByRole("button", { name: "See more" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load more transactions. Try again.");
    expect(screen.getByRole("button", { name: "See more" })).toBeEnabled();
  });

  it("styles refunds differently from charges", () => {
    render(<UsagePane transactions={testTransactions} />);
    const refund = screen.getByText("Failed generation refund").closest("div")?.parentElement as HTMLElement;
    const refunded = within(refund).getByText("Refunded");

    expect(refunded.className).toContain("text-foreground");
  });

  it("renders matching loading skeletons for billing and usage", () => {
    const billing = render(<BillingSkeleton />);
    expect(billing.getByRole("heading", { name: "Billing" })).toBeInTheDocument();
    expect(billing.container.querySelector("[aria-hidden='true']")).not.toBeNull();

    const usage = render(<UsageSkeleton />);
    expect(usage.getByRole("heading", { name: "Usage" })).toBeInTheDocument();
    expect(usage.queryByText("Download all")).not.toBeInTheDocument();
    expect(usage.container.querySelector("[aria-hidden='true']")).not.toBeNull();
  });
});
