import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { modelsForMode, toModelOption } from "@/components/studio/utils";
import { testOfferings as offerings } from "@/test/fixtures";
import { routerMock } from "~/vitest.setup";
import { PricingCustomTopUp } from "./pricing-custom-top-up";

const createTopUpCheckoutMock = vi.hoisted(() => vi.fn());

vi.mock("./actions", () => ({ createTopUpCheckout: createTopUpCheckoutMock }));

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

describe("custom top-up", () => {
  afterEach(() => {
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: undefined });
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

  it("sends signed-out buyers to sign in before checkout", async () => {
    createTopUpCheckoutMock.mockResolvedValue({ ok: false, status: 401, message: "Unauthorized" });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Top up/ }));

    expect(routerMock.push).toHaveBeenCalledWith("/login?next=%2Fpricing");
  });
});
