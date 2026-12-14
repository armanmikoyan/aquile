import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testTransactions } from "@/test/fixtures";
import { BillingPane } from ".";
import { BillingSkeleton, UsageSkeleton } from "./billing-skeleton";
import { UsagePane } from "./usage-pane";

describe("billing pane", () => {
  it("shows the balance, the payment method and the top-up prompt", () => {
    render(<BillingPane balance={10.54} />);

    expect(screen.getByText("Available balance")).toBeInTheDocument();
    expect(screen.getByText("$10.54")).toBeInTheDocument();
    expect(screen.getByText("Payment method")).toBeInTheDocument();
    expect(screen.getByText("Paddle")).toBeInTheDocument();
    expect(screen.getByText("Running low?")).toBeInTheDocument();
  });
});

describe("usage pane", () => {
  it("prints every ledger entry with its signed amount", () => {
    render(<UsagePane transactions={testTransactions} />);

    for (const transaction of testTransactions) {
      expect(screen.getAllByText(transaction.title).length).toBeGreaterThan(0);
    }

    const rows = screen.getAllByText(/^[+−]\$/);
    expect(rows).toHaveLength(testTransactions.length);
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
    expect(billing.getByText("Payment method")).toBeInTheDocument();
    expect(billing.container.querySelector("[aria-hidden='true']")).not.toBeNull();

    const usage = render(<UsageSkeleton />);
    expect(usage.getByRole("heading", { name: "Usage" })).toBeInTheDocument();
    expect(usage.getByText("Download all")).toBeInTheDocument();
    expect(usage.container.querySelector("[aria-hidden='true']")).not.toBeNull();
  });
});
