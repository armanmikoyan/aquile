import { initializePaddle, type Paddle, type PaddleEventData } from "@paddle/paddle-js";
import type { PaddleEnvironment } from "./types";

export type PaddleCheckoutTotals = {
  taxCents: number;
  totalCents: number;
};

/** Initialise Paddle with the dialog's event handler and inline checkout settings. */
export function initializePaddleCheckout({
  token,
  environment,
  onEvent,
}: {
  token: string;
  environment?: PaddleEnvironment;
  onEvent: (event: PaddleEventData) => void;
}): Promise<Paddle | undefined> {
  if (!token) return Promise.resolve(undefined);

  const resolvedEnvironment =
    environment ?? (token.startsWith("test_") ? "sandbox" : token.startsWith("live_") ? "production" : undefined);
  return initializePaddle({
    token,
    ...(resolvedEnvironment ? { environment: resolvedEnvironment } : {}),
    eventCallback: onEvent,
    checkout: {
      settings: {
        displayMode: "inline",
        variant: "one-page",
        theme: "dark",
        locale: "en",
        showAddDiscounts: false,
        showAddTaxId: false,
        allowedPaymentMethods: ["card", "apple_pay", "google_pay"],
        frameTarget: "paddle-top-up-frame",
        frameInitialHeight: 450,
        frameStyle: "width: 100%; min-width: 286px; background-color: transparent; border: none;",
      },
    },
  });
}

export function openPaddleCheckout(paddle: Paddle | undefined, transactionId: string): boolean {
  if (!paddle) return false;

  paddle.Checkout.open({ transactionId });

  return true;
}

export function closePaddleCheckout(paddle: Paddle | null | undefined): void {
  try {
    paddle?.Checkout.close();
  } catch {
    // Checkout may already be closed when the dialog unmounts.
  }
}

export function paddleCheckoutTotals(event: PaddleEventData): PaddleCheckoutTotals | null {
  const totals = event.data?.totals;

  if (!totals) return null;

  const taxCents = Math.round(Number(totals.tax) * 100);
  const totalCents = Math.round(Number(totals.total) * 100);

  if (!Number.isFinite(taxCents) || !Number.isFinite(totalCents)) return null;

  return { taxCents, totalCents };
}
