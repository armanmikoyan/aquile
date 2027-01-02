import { randomUUID } from "node:crypto";
import { loadEnvFile } from "node:process";
import { Environment, Paddle } from "@paddle/paddle-node-sdk";
import { expect, it } from "vitest";
import { config } from "@/infra/config";
import { CURRENCY, PROCESSING_FEE } from "../constants";
import { createCheckout } from "./paddle";

function sandboxClient() {
  loadEnvFile(".env");
  if (process.env.PADDLE_ENVIRONMENT !== "sandbox" || config.paddleEnvironment() !== "sandbox") {
    throw new Error("The checkout integration test requires Paddle sandbox credentials.");
  }

  return new Paddle(config.paddleApiKey(), { environment: Environment.sandbox });
}

// Creates one unpaid transaction in the configured Paddle sandbox.
it.runIf(process.env.TEST_PADDLE_CHECKOUT === "1")(
  "stores the balance credit and processing fee as separate checkout items",
  async () => {
    const paddle = sandboxClient();
    const userId = randomUUID();
    const amountCents = 500;
    const checkout = await createCheckout({ userId, amountCents });
    const transaction = await paddle.transactions.get(checkout.transactionId);

    expect(transaction.customData).toMatchObject({
      userId,
      amountCents,
      processingFeeCents: checkout.feeCents,
      feeVersion: PROCESSING_FEE.version,
    });
    expect(transaction.currencyCode).toBe(CURRENCY);
    expect(transaction.checkout?.url).toBe(checkout.checkoutUrl);
    expect(transaction.details?.totals?.subtotal).toBe(String(amountCents + checkout.feeCents));

    const amounts = transaction.items.map(({ price, quantity }) => {
      expect(quantity).toBe(1);
      expect(price?.productId).toBe(config.paddleProductId());
      expect(price?.taxMode).toBe("external");
      return price?.unitPrice.amount;
    });
    expect(amounts).toHaveLength(2);
    expect(amounts).toEqual(expect.arrayContaining([String(amountCents), String(checkout.feeCents)]));
  },
  30_000,
);
