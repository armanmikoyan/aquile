import { useState } from "react";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { modelsForMode } from "@/lib/catalog/options";
import { toModelOption } from "@/lib/catalog/utils";
import { testOfferings as offerings } from "@/test/fixtures/catalog";
import { routerMock } from "@/test/mocks/navigation";
import { resetLiveBalance, setLiveBalance, getLiveBalance } from "@/lib/billing/balance-store";
import { PricingCustomTopUp } from "./pricing-custom-top-up";

const createTopUpCheckoutMock = vi.hoisted(() => vi.fn());
const confirmTopUpCheckoutMock = vi.hoisted(() => vi.fn());
const initializePaddleCheckoutMock = vi.hoisted(() => vi.fn());
const openPaddleCheckoutMock = vi.hoisted(() => vi.fn());
const closePaddleCheckoutMock = vi.hoisted(() => vi.fn());
const paddleCheckoutTotalsMock = vi.hoisted(() => vi.fn());
const fireBalanceRewardMock = vi.hoisted(() => vi.fn());

vi.mock("./actions", () => ({
  createTopUpCheckout: createTopUpCheckoutMock,
  confirmTopUpCheckout: confirmTopUpCheckoutMock,
}));
vi.mock("./paddle", () => ({
  initializePaddleCheckout: initializePaddleCheckoutMock,
  openPaddleCheckout: openPaddleCheckoutMock,
  closePaddleCheckout: closePaddleCheckoutMock,
  paddleCheckoutTotals: paddleCheckoutTotalsMock,
}));
vi.mock("@/components/sidebar/account-spotlight", () => ({ fireBalanceReward: fireBalanceRewardMock }));

const models = offerings.map(toModelOption);
const videoRates = modelsForMode(models, "video");
const imageRates = modelsForMode(models, "image");

function Harness() {
  const [amount, setAmount] = useState(5);

  return (
    <PricingCustomTopUp videoModels={videoRates} imageModels={imageRates} amount={amount} onAmountChange={setAmount} />
  );
}

function renderCard() {
  return render(<Harness />);
}

function paddleEvent() {
  return initializePaddleCheckoutMock.mock.calls.at(-1)?.[0]?.onEvent as (event: {
    name?: string;
    data?: { transaction_id: string; totals?: { tax: number; total: number } };
  }) => void;
}

describe("custom top-up", () => {
  beforeEach(() => {
    createTopUpCheckoutMock.mockReset();
    confirmTopUpCheckoutMock.mockReset();
    initializePaddleCheckoutMock.mockReset();
    openPaddleCheckoutMock.mockReset();
    closePaddleCheckoutMock.mockReset();
    paddleCheckoutTotalsMock.mockReset();
    fireBalanceRewardMock.mockReset();
    routerMock.refresh.mockReset();
    resetLiveBalance();
    initializePaddleCheckoutMock.mockResolvedValue({ Checkout: { open: vi.fn(), close: vi.fn() } });
    openPaddleCheckoutMock.mockReturnValue(true);
    paddleCheckoutTotalsMock.mockImplementation((event: { data?: { totals?: { tax: number; total: number } } }) => {
      const totals = event.data?.totals;

      if (!totals) return null;

      return { taxCents: Math.round(totals.tax * 100), totalCents: Math.round(totals.total * 100) };
    });
    confirmTopUpCheckoutMock.mockResolvedValue({ ok: true, balance: 100 });
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: undefined });
    resetLiveBalance();
  });

  it("starts at the minimum amount", () => {
    renderCard();
    const slider = screen.getByRole("slider", { name: "Custom top-up amount" });
    expect(slider).toHaveAttribute("aria-valuemin", "5");
    expect(slider).toHaveAttribute("aria-valuenow", "5");
    expect(screen.getByRole("button", { name: "Decrease amount" })).toBeDisabled();
  });

  it("steps the amount up one dollar per press", async () => {
    renderCard();
    await userEvent.click(screen.getByRole("button", { name: "Increase amount" }));

    expect(screen.getByRole("slider", { name: "Custom top-up amount" })).toHaveAttribute("aria-valuenow", "6");
  });

  it("pulses the haptic motor when the amount is stepped", async () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: vibrate });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: "Increase amount" }));

    expect(vibrate).toHaveBeenCalledWith(8);
  });

  it("shows the selected model's asset estimate in the box", async () => {
    renderCard();

    expect(screen.getByText("videos")).toBeInTheDocument();
    expect(screen.queryByText(/\/ second/)).not.toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Model" }));
    const dialog = await screen.findByRole("dialog", { name: "Choose a model" });
    expect(within(dialog).getByRole("button", { name: /Seedance/ })).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: /Aquile Image 2/ }));

    expect(screen.queryByText("$0.07")).not.toBeInTheDocument();
    expect(screen.queryByText("/ image")).not.toBeInTheDocument();
    expect(screen.getByText("images")).toBeInTheDocument();
  });

  it("asks the engine for a checkout with the chosen amount", async () => {
    createTopUpCheckoutMock.mockResolvedValue({ ok: false, status: 400, message: "Checkout could not start." });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));

    expect(createTopUpCheckoutMock).toHaveBeenCalledWith(5);
    expect(await screen.findByRole("alert")).toHaveTextContent("Checkout could not start.");
  });

  it("shows missing runtime configuration without initializing Paddle", async () => {
    createTopUpCheckoutMock.mockResolvedValue({ ok: false, status: 503, message: "Checkout is unavailable" });
    renderCard();
    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Checkout is unavailable");
    expect(initializePaddleCheckoutMock).not.toHaveBeenCalled();
  });

  it("shows a local error when Paddle cannot load instead of following a payment link loop", async () => {
    createTopUpCheckoutMock.mockResolvedValue({
      ok: true,
      paddleClientToken: "test_token",
      transactionId: "txn_1",
      checkoutUrl: "/settings/billing?_ptxn=txn_1",
      feeCents: 46,
    });
    initializePaddleCheckoutMock.mockRejectedValue(new Error("Offline"));
    renderCard();
    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Checkout could not open");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the Paddle checkout modal for the created transaction", async () => {
    createTopUpCheckoutMock.mockResolvedValue({
      ok: true,
      paddleClientToken: "test_token",
      transactionId: "txn_1",
      checkoutUrl: "https://checkout.paddle.test/txn_1",
      feeCents: 46,
    });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));

    await waitFor(() =>
      expect(initializePaddleCheckoutMock).toHaveBeenCalledWith({
        token: "test_token",
        onEvent: expect.any(Function),
      }),
    );
    expect(openPaddleCheckoutMock).toHaveBeenCalledWith(expect.anything(), "txn_1");
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass(
      "h-[min(42rem,calc(100dvh-2rem))]",
      "w-[min(28rem,calc(100vw-2rem))]",
      "max-w-none",
      "rounded-xl",
      "sm:max-w-none",
    );
    expect(dialog).not.toHaveClass("h-svh");
    expect(dialog).not.toHaveClass("w-screen");
    expect(screen.queryByText("A processing fee and applicable tax are added at checkout.")).not.toBeInTheDocument();
    expect(dialog.querySelector("[data-paddle-skeleton]")).not.toBeInTheDocument();
    expect(dialog.querySelector("[data-paddle-processing]")).not.toBeInTheDocument();
    expect(paddleEvent()).toEqual(expect.any(Function));
    expect(dialog).toHaveTextContent("Top up $5");
    expect(dialog).toHaveTextContent("Top-up");
    expect(dialog).toHaveTextContent("$5.00");
    expect(dialog).toHaveTextContent("Payment processing fee");
    expect(dialog).not.toHaveTextContent("2.9% + $0.30");
    expect(dialog).toHaveTextContent("$0.46");
    expect(dialog).toHaveTextContent("Tax");
    expect(dialog).not.toHaveTextContent("Calculated at checkout");
    expect(dialog).toHaveTextContent("$5.46");
    const summary = dialog.querySelector("[data-paddle-summary]");
    expect(dialog.querySelector(".overflow-y-auto")?.contains(summary)).toBe(true);
    expect(summary).toHaveClass("mt-auto", "flex", "flex-col", "gap-1", "pt-2", "pb-2.5");
    expect(screen.getByText("Payment processing fee").parentElement?.parentElement).toBe(summary);
    expect(screen.getByText("Tax").parentElement?.parentElement).toBe(summary);
    expect(dialog).not.toHaveTextContent("Learn more");
    expect(dialog).not.toHaveTextContent("+ tax");
    const feeIndex = dialog.textContent?.indexOf("Payment processing fee") ?? -1;
    const taxIndex = dialog.textContent?.indexOf("Tax") ?? -1;
    const totalIndex = dialog.textContent?.indexOf("Total") ?? -1;
    expect(taxIndex).toBeGreaterThan(feeIndex);
    expect(totalIndex).toBeGreaterThan(taxIndex);
    const frame = dialog.querySelector(".paddle-top-up-frame");
    expect(frame).toHaveClass("shrink-0");
    const summaryLabel = screen.getByText("Top-up");
    expect(frame?.compareDocumentPosition(summaryLabel) ?? 0).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    const taxLabel = screen.getByText("Tax");
    expect(frame?.compareDocumentPosition(taxLabel) ?? 0).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("shows Paddle's calculated tax and total once checkout emits totals", async () => {
    createTopUpCheckoutMock.mockResolvedValue({
      ok: true,
      paddleClientToken: "test_token",
      transactionId: "txn_1",
      checkoutUrl: "https://checkout.paddle.test/txn_1",
      feeCents: 46,
    });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    await waitFor(() => expect(initializePaddleCheckoutMock).toHaveBeenCalled());

    const onEvent = paddleEvent();
    act(() =>
      onEvent({ name: "checkout.updated", data: { transaction_id: "txn_1", totals: { tax: 0.53, total: 5.99 } } }),
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).not.toHaveTextContent("Calculated by Paddle");
    expect(dialog).toHaveTextContent("$0.53");
    expect(dialog).toHaveTextContent("$5.99");
  });

  it("leaves payment processing to Paddle without rendering a custom overlay", async () => {
    createTopUpCheckoutMock.mockResolvedValue({
      ok: true,
      paddleClientToken: "test_token",
      transactionId: "txn_1",
      checkoutUrl: "https://checkout.paddle.test/txn_1",
      feeCents: 46,
    });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    await waitFor(() => expect(initializePaddleCheckoutMock).toHaveBeenCalled());

    const onEvent = paddleEvent();
    act(() => onEvent({ name: "checkout.payment.initiated", data: { transaction_id: "txn_1" } }));

    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector("[data-paddle-processing]")).not.toBeInTheDocument();
    expect(screen.queryByText("Processing payment…")).not.toBeInTheDocument();
    expect(screen.queryByText("Confirm payment method")).not.toBeInTheDocument();
    expect(screen.queryByText("Choose how to pay — your balance updates instantly.")).not.toBeInTheDocument();
    expect(screen.queryByText("Payment processing fee")).not.toBeInTheDocument();
    expect(screen.queryByText("Tax")).not.toBeInTheDocument();
    expect(screen.queryByText("Total")).not.toBeInTheDocument();
    expect(dialog.querySelector("[data-paddle-summary]")).not.toBeInTheDocument();
  });

  it("keeps Paddle's completion screen open, waits for the confirmed balance, and bursts the reward when it updates", async () => {
    setLiveBalance(10);
    createTopUpCheckoutMock.mockResolvedValue({
      ok: true,
      paddleClientToken: "test_token",
      transactionId: "txn_1",
      checkoutUrl: "https://checkout.paddle.test/txn_1",
      feeCents: 46,
    });
    let finishConfirm!: (value: { ok: true; balance: number }) => void;
    confirmTopUpCheckoutMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          finishConfirm = resolve;
        }),
    );
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    await waitFor(() => expect(initializePaddleCheckoutMock).toHaveBeenCalled());
    act(() => paddleEvent()({ name: "checkout.completed", data: { transaction_id: "txn_1" } }));

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(getLiveBalance()).toBe(10);
    expect(screen.getByRole("status")).toHaveTextContent("Confirming your top-up");
    expect(confirmTopUpCheckoutMock).toHaveBeenCalledWith("txn_1");
    expect(closePaddleCheckoutMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("heading", { name: "Payment received" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog").querySelector("[data-paddle-summary]")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog").querySelector("[data-paddle-close-backdrop]")).not.toBeInTheDocument();
    expect(screen.queryByText("Confirm payment method")).not.toBeInTheDocument();
    expect(screen.queryByText("Choose how to pay — your balance updates instantly.")).not.toBeInTheDocument();
    expect(document.querySelector("[data-party-overlay]")).not.toBeInTheDocument();
    expect(document.querySelector("[data-party-particle]")).not.toBeInTheDocument();
    expect(screen.queryByText("Payment successful")).not.toBeInTheDocument();
    expect(fireBalanceRewardMock).not.toHaveBeenCalled();

    await act(async () => {
      finishConfirm({ ok: true, balance: 15 });
    });
    await waitFor(() => expect(fireBalanceRewardMock).toHaveBeenCalledOnce());
    expect(getLiveBalance()).toBe(15);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(closePaddleCheckoutMock).not.toHaveBeenCalled();
    await waitFor(() => expect(closePaddleCheckoutMock).toHaveBeenCalledOnce());
    expect(fireBalanceRewardMock).toHaveBeenCalledOnce();
    expect(routerMock.refresh).not.toHaveBeenCalled();
  });

  it("retries a pending payment confirmation until the credited balance is returned", async () => {
    setLiveBalance(10);
    createTopUpCheckoutMock.mockResolvedValue({
      ok: true,
      paddleClientToken: "test_token",
      transactionId: "txn_1",
      checkoutUrl: "https://checkout.paddle.test/txn_1",
      feeCents: 46,
    });
    confirmTopUpCheckoutMock
      .mockResolvedValueOnce({ ok: false, status: 409, message: "Still confirming." })
      .mockResolvedValueOnce({ ok: true, balance: 15 });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    await waitFor(() => expect(initializePaddleCheckoutMock).toHaveBeenCalled());
    act(() => paddleEvent()({ name: "checkout.completed", data: { transaction_id: "txn_1" } }));

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await waitFor(() => expect(confirmTopUpCheckoutMock).toHaveBeenCalledTimes(2), { timeout: 2000 });
    expect(getLiveBalance()).toBe(15);
    expect(routerMock.refresh).not.toHaveBeenCalled();
    expect(fireBalanceRewardMock).toHaveBeenCalledOnce();
  });

  it("ignores closed, mismatched, duplicate and missing-ID events and confirms only the active transaction", async () => {
    createTopUpCheckoutMock
      .mockResolvedValueOnce({ ok: true, paddleClientToken: "test_token", transactionId: "txn_1", feeCents: 46 })
      .mockResolvedValueOnce({ ok: true, paddleClientToken: "test_token", transactionId: "txn_2", feeCents: 46 });
    renderCard();
    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    const stale = paddleEvent();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    const active = paddleEvent();
    act(() => {
      stale({ name: "checkout.completed", data: { transaction_id: "txn_1" } });
      active({ name: "checkout.completed", data: { transaction_id: "txn_1", totals: { tax: 9, total: 14 } } });
      active({ name: "checkout.completed" });
    });
    expect(screen.getByRole("dialog")).not.toHaveTextContent("$14.00");
    expect(confirmTopUpCheckoutMock).not.toHaveBeenCalled();
    await act(async () => {
      active({ name: "checkout.completed", data: { transaction_id: "txn_2" } });
      active({ name: "checkout.completed", data: { transaction_id: "txn_2" } });
    });
    expect(confirmTopUpCheckoutMock).toHaveBeenCalledExactlyOnceWith("txn_2");
    expect(fireBalanceRewardMock).toHaveBeenCalledOnce();
  });

  it("keeps unrelated balance changes separate from a pending payment even after closing", async () => {
    createTopUpCheckoutMock.mockResolvedValue({
      ok: true,
      paddleClientToken: "test_token",
      transactionId: "txn_1",
      feeCents: 46,
    });
    confirmTopUpCheckoutMock.mockResolvedValue({ ok: false, status: 409 });
    renderCard();
    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    vi.useFakeTimers();
    act(() => paddleEvent()({ name: "checkout.completed", data: { transaction_id: "txn_1" } }));
    act(() => setLiveBalance(8));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    vi.useRealTimers();
    await userEvent.keyboard("{Escape}");
    expect(getLiveBalance()).toBe(8);
    expect(fireBalanceRewardMock).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("pending");
  });

  it("shows a terminal confirmation error without crediting the balance", async () => {
    createTopUpCheckoutMock.mockResolvedValue({
      ok: true,
      paddleClientToken: "test_token",
      transactionId: "txn_1",
      feeCents: 46,
    });
    confirmTopUpCheckoutMock.mockResolvedValue({ ok: false, status: 404 });
    renderCard();
    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    act(() => paddleEvent()({ name: "checkout.completed", data: { transaction_id: "txn_1" } }));
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t confirm");
    expect(confirmTopUpCheckoutMock).toHaveBeenCalledOnce();
    expect(fireBalanceRewardMock).not.toHaveBeenCalled();
  });

  it("ignores a slow confirmation from a previous checkout", async () => {
    createTopUpCheckoutMock
      .mockResolvedValueOnce({ ok: true, paddleClientToken: "test_token", transactionId: "txn_1", feeCents: 46 })
      .mockResolvedValueOnce({ ok: true, paddleClientToken: "test_token", transactionId: "txn_2", feeCents: 46 });
    let finish!: (value: { ok: true; balance: number }) => void;
    confirmTopUpCheckoutMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    renderCard();
    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    act(() => paddleEvent()({ name: "checkout.completed", data: { transaction_id: "txn_1" } }));
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    await act(async () => finish({ ok: true, balance: 15 }));
    expect(getLiveBalance()).toBeNull();
    expect(fireBalanceRewardMock).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toHaveTextContent("Confirm payment method");
  });

  it("surfaces Paddle payment failures and flat checkout errors", async () => {
    createTopUpCheckoutMock.mockResolvedValue({
      ok: true,
      paddleClientToken: "test_token",
      transactionId: "txn_1",
      feeCents: 46,
    });
    renderCard();
    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    act(() => paddleEvent()({ name: "checkout.payment.failed", data: { transaction_id: "txn_1" } }));
    expect(screen.getByRole("alert")).toHaveTextContent("Payment failed");
    act(() => paddleEvent()({ name: "checkout.error" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Checkout could not open");
    expect(confirmTopUpCheckoutMock).not.toHaveBeenCalled();
  });

  it("sends signed-out buyers to sign in before checkout", async () => {
    createTopUpCheckoutMock.mockResolvedValue({ ok: false, status: 401, message: "Unauthorized" });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));

    expect(routerMock.push).toHaveBeenCalledWith("/login?next=%2Fpricing");
  });
});
