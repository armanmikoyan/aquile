import { StrictMode } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLiveBalance, resetLiveBalance } from "@/lib/billing/balance-store";
import Page from "./page";

const mocks = vi.hoisted(() => ({
  engineGet: vi.fn(),
  engineSend: vi.fn(),
  initialize: vi.fn(),
  open: vi.fn(),
  reward: vi.fn(),
}));

vi.mock("@/lib/engine/data", () => ({ engineGet: mocks.engineGet, engineSend: mocks.engineSend }));
vi.mock("@/components/pricing/paddle", () => ({
  initializePaddleCheckout: mocks.initialize,
  openPaddleCheckout: mocks.open,
  closePaddleCheckout: vi.fn(),
  paddleCheckoutTotals: () => null,
}));
vi.mock("@/components/sidebar/account-spotlight", () => ({ fireBalanceReward: mocks.reward }));

describe("billing payment links", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("PADDLE_CLIENT_TOKEN", " test_runtime ");
    vi.stubEnv("PADDLE_ENVIRONMENT", "sandbox");
    vi.stubEnv("NEXT_PUBLIC_PADDLE_CLIENT_TOKEN", "");
    vi.stubEnv("NEXT_PUBLIC_PADDLE_ENV", " ");
    mocks.engineGet.mockResolvedValue({ balance: { availableMicros: -1_000_000, reservedMicros: 1 } });
    mocks.initialize.mockResolvedValue({});
    mocks.open.mockReturnValue(true);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetLiveBalance();
    window.history.replaceState(null, "", "/");
  });

  it("consumes _ptxn once, opens the existing checkout with runtime credentials and confirms its ID", async () => {
    window.history.replaceState(null, "", "/settings/billing?_ptxn=txn_1&keep=yes#section");
    mocks.engineSend.mockResolvedValue({ ok: true, data: { balance: { availableMicros: 4_000_000 } } });
    const page = await Page({ searchParams: Promise.resolve({ _ptxn: "txn_1" }) });
    render(<StrictMode>{page}</StrictMode>);

    await waitFor(() => expect(mocks.open).toHaveBeenCalledOnce());
    expect(mocks.open).toHaveBeenCalledWith({}, "txn_1");
    expect(mocks.initialize).toHaveBeenCalledWith({
      token: "test_runtime",
      environment: "sandbox",
      onEvent: expect.any(Function),
    });
    expect(window.location.search + window.location.hash).toBe("?keep=yes#section");
    expect(screen.getByRole("dialog")).not.toHaveTextContent("$0.00");
    expect(mocks.engineSend).not.toHaveBeenCalled();
    expect(getLiveBalance()).toBe(-1);
    await act(async () => {
      mocks.initialize.mock.calls[0][0].onEvent({ name: "checkout.completed", data: { transaction_id: "txn_1" } });
    });
    expect(mocks.engineSend).toHaveBeenCalledWith("/api/v1/billing/top-ups/txn_1", { method: "GET" });
    expect(screen.getByText("$4.00")).toBeInTheDocument();
  });

  it("dismisses the completion screen and never rewards or retries a refunded top-up", async () => {
    mocks.engineSend.mockResolvedValue({ ok: false, status: 410, message: "Payment reversed." });
    render(await Page({ searchParams: Promise.resolve({ _ptxn: "txn_1" }) }));
    await waitFor(() => expect(mocks.open).toHaveBeenCalledOnce());
    await act(async () => {
      mocks.initialize.mock.calls[0][0].onEvent({ name: "checkout.completed", data: { transaction_id: "txn_1" } });
    });

    expect(screen.getByRole("alert")).toHaveTextContent("refunded or charged back");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText(/pending/i)).not.toBeInTheDocument();
    expect(mocks.engineSend).toHaveBeenCalledOnce();
    expect(mocks.reward).not.toHaveBeenCalled();
    expect(getLiveBalance()).toBe(-1);
  });

  it("keeps normal billing visits free of checkout and displays debt and small holds", async () => {
    render(await Page({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText("-$1.00")).toBeInTheDocument();
    expect(screen.getByText("$0.000001")).toBeInTheDocument();
    expect(mocks.initialize).not.toHaveBeenCalled();
  });

  it("shows a configuration error instead of redirecting back to billing", async () => {
    vi.stubEnv("PADDLE_CLIENT_TOKEN", "");
    render(await Page({ searchParams: Promise.resolve({ _ptxn: "txn_1" }) }));
    expect(screen.getByRole("alert")).toHaveTextContent("Checkout is unavailable");
    expect(mocks.initialize).not.toHaveBeenCalled();
  });

  it("rejects ambiguous payment links", async () => {
    render(await Page({ searchParams: Promise.resolve({ _ptxn: ["txn_1", "txn_2"] }) }));
    expect(screen.getByRole("alert")).toHaveTextContent("payment link is invalid");
    expect(mocks.initialize).not.toHaveBeenCalled();
  });

  it("never seeds a zero balance from a failed read", async () => {
    mocks.engineGet.mockResolvedValue(null);
    render(await Page({ searchParams: Promise.resolve({}) }));
    expect(screen.getByRole("alert")).toHaveTextContent("balance is unavailable");
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
    expect(getLiveBalance()).toBeNull();
  });
});
