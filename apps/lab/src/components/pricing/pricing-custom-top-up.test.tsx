import { useState } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { modelsForMode } from "@/lib/catalog/options";
import { toModelOption } from "@/lib/catalog/utils";
import { testOfferings as offerings } from "@/test/fixtures/catalog";
import { routerMock } from "@/test/mocks/navigation";
import { resetLiveBalance, setLiveBalance, getLiveBalance } from "@/components/sidebar/balance-store";
import { PricingCustomTopUp } from "./pricing-custom-top-up";

const createTopUpCheckoutMock = vi.hoisted(() => vi.fn());
const confirmTopUpCheckoutMock = vi.hoisted(() => vi.fn());
const fetchTopUpBalanceMock = vi.hoisted(() => vi.fn());
const initializePaddleCheckoutMock = vi.hoisted(() => vi.fn());
const openPaddleCheckoutMock = vi.hoisted(() => vi.fn());
const closePaddleCheckoutMock = vi.hoisted(() => vi.fn());
const paddleCheckoutTotalsMock = vi.hoisted(() => vi.fn());
const fireBalanceRewardMock = vi.hoisted(() => vi.fn());

vi.mock("./actions", () => ({
  createTopUpCheckout: createTopUpCheckoutMock,
  confirmTopUpCheckout: confirmTopUpCheckoutMock,
  fetchTopUpBalance: fetchTopUpBalanceMock,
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
    <PricingCustomTopUp
      videoModels={videoRates}
      imageModels={imageRates}
      amount={amount}
      onAmountChange={setAmount}
      paddleClientToken="test_token"
    />
  );
}

function renderCard() {
  return render(<Harness />);
}

function paddleEvent() {
  return initializePaddleCheckoutMock.mock.calls[0]?.[0]?.onEvent as (event: {
    name?: string;
    data?: { totals?: { tax: number; total: number } };
  }) => void;
}

describe("custom top-up", () => {
  beforeEach(() => {
    createTopUpCheckoutMock.mockReset();
    confirmTopUpCheckoutMock.mockReset();
    fetchTopUpBalanceMock.mockReset();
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
    fetchTopUpBalanceMock.mockResolvedValue({ ok: true, balance: 100 });
  });

  afterEach(() => {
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

  it("shows the selected model's rate and asset estimate in the box", async () => {
    renderCard();

    expect(screen.getByText("$0.085")).toBeInTheDocument();
    expect(screen.getByText(/\/ second/)).toBeInTheDocument();
    expect(screen.getByText("videos")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: "Image" }));

    expect(screen.getByText("$0.07")).toBeInTheDocument();
    expect(screen.getByText("/ image")).toBeInTheDocument();
    expect(screen.getByText("images")).toBeInTheDocument();
  });

  it("asks the engine for a checkout with the chosen amount", async () => {
    createTopUpCheckoutMock.mockResolvedValue({ ok: false, status: 400, message: "Checkout could not start." });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));

    expect(createTopUpCheckoutMock).toHaveBeenCalledWith(5);
    expect(await screen.findByRole("alert")).toHaveTextContent("Checkout could not start.");
  });

  it("opens the Paddle checkout modal for the created transaction", async () => {
    createTopUpCheckoutMock.mockResolvedValue({
      ok: true,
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
      transactionId: "txn_1",
      checkoutUrl: "https://checkout.paddle.test/txn_1",
      feeCents: 46,
    });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    await waitFor(() => expect(initializePaddleCheckoutMock).toHaveBeenCalled());

    const onEvent = paddleEvent();
    act(() => onEvent({ name: "checkout.updated", data: { totals: { tax: 0.53, total: 5.99 } } }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).not.toHaveTextContent("Calculated by Paddle");
    expect(dialog).toHaveTextContent("$0.53");
    expect(dialog).toHaveTextContent("$5.99");
  });

  it("leaves payment processing to Paddle without rendering a custom overlay", async () => {
    createTopUpCheckoutMock.mockResolvedValue({
      ok: true,
      transactionId: "txn_1",
      checkoutUrl: "https://checkout.paddle.test/txn_1",
      feeCents: 46,
    });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));
    await waitFor(() => expect(initializePaddleCheckoutMock).toHaveBeenCalled());

    const onEvent = paddleEvent();
    act(() => onEvent({ name: "checkout.payment.initiated" }));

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
    act(() => paddleEvent()({ name: "checkout.completed" }));

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(getLiveBalance()).toBe(10);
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
    act(() => paddleEvent()({ name: "checkout.completed" }));

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await waitFor(() => expect(confirmTopUpCheckoutMock).toHaveBeenCalledTimes(2), { timeout: 2000 });
    expect(getLiveBalance()).toBe(15);
    expect(routerMock.refresh).not.toHaveBeenCalled();
    expect(fireBalanceRewardMock).toHaveBeenCalledOnce();
  });

  it("sends signed-out buyers to sign in before checkout", async () => {
    createTopUpCheckoutMock.mockResolvedValue({ ok: false, status: 401, message: "Unauthorized" });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));

    expect(routerMock.push).toHaveBeenCalledWith("/login?next=%2Fpricing");
  });
});
