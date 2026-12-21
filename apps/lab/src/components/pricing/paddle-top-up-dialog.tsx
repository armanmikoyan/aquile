"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckoutEventNames, type Paddle, type PaddleEventData } from "@paddle/paddle-js";
import { Dialog, DialogContent, DialogTitle } from "@/ui/dialog";
import { PRICING_COPY } from "./constants";
import { useTopUpConfirmation } from "./hooks/use-top-up-confirmation";
import {
  closePaddleCheckout,
  initializePaddleCheckout,
  openPaddleCheckout,
  paddleCheckoutTotals,
  type PaddleCheckoutTotals,
} from "./paddle";
import type { PaddleEnvironment } from "./types";
import { amountLabel, formatUSD } from "@/lib/billing/money";

type PaddleTopUpDialogProps = {
  summary?: { amount: number; feeCents: number };
  transactionId: string;
  token: string;
  environment?: PaddleEnvironment;
};

const DIALOG_EXIT_MS = 200;

export function PaddleTopUpDialog({ summary, transactionId, token, environment }: PaddleTopUpDialogProps) {
  const [showCheckout, setOpen] = useState(true);
  const paddle = useRef<Paddle | null>(null);
  const [phase, setPhase] = useState<"ready" | "processing" | "completed" | "paymentFailed" | "checkoutError">("ready");
  const [liveTotals, setTotals] = useState<PaddleCheckoutTotals | null>(null);
  const confirmation = useTopUpConfirmation(transactionId, phase === "completed");
  // A reversed top-up must not leave Paddle's completion screen visible.
  const open = showCheckout && confirmation !== "refunded";
  const showDetails = phase === "ready" || phase === "paymentFailed";
  const copy = PRICING_COPY.topUps.custom;

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    let completed = false;

    function failCheckout() {
      if (cancelled || completed) return;
      cancelled = true;
      setPhase("checkoutError");
      setOpen(false);
    }

    const handleEvent = (event: PaddleEventData) => {
      if (cancelled || completed) return;
      // Paddle emits flat initialization errors without a transaction payload.
      if (event.data && event.data.transaction_id !== transactionId) return;
      if (
        event.name === CheckoutEventNames.CHECKOUT_ERROR ||
        event.name === CheckoutEventNames.CHECKOUT_PAYMENT_ERROR
      ) {
        failCheckout();
        return;
      }
      if (!event.data) return;

      const nextTotals = paddleCheckoutTotals(event);
      if (nextTotals) setTotals(nextTotals);

      switch (event.name) {
        case CheckoutEventNames.CHECKOUT_PAYMENT_INITIATED:
          setPhase("processing");
          break;
        case CheckoutEventNames.CHECKOUT_FAILED:
        case CheckoutEventNames.CHECKOUT_PAYMENT_FAILED:
          setPhase("paymentFailed");
          break;
        case CheckoutEventNames.CHECKOUT_COMPLETED:
          completed = true;
          setPhase("completed");
          break;
        case CheckoutEventNames.CHECKOUT_CLOSED:
          setOpen(false);
          break;
      }
    };

    async function start() {
      // Consume the default payment link before Paddle.js can also auto-open it.
      const url = new URL(window.location.href);
      if (url.searchParams.has("_ptxn")) {
        url.searchParams.delete("_ptxn");
        window.history.replaceState(null, "", url);
      }
      const instance = await initializePaddleCheckout({
        token,
        ...(environment ? { environment } : {}),
        onEvent: handleEvent,
      });
      if (cancelled) return;
      paddle.current = instance ?? null;
      if (!openPaddleCheckout(instance, transactionId)) failCheckout();
    }

    queueMicrotask(() => {
      if (!cancelled) void start().catch(failCheckout);
    });

    return () => {
      cancelled = true;
    };
  }, [environment, open, transactionId, token]);

  const close = useCallback(() => {
    if (!paddle.current) return;
    closePaddleCheckout(paddle.current);
    paddle.current = null;
  }, []);

  useEffect(() => {
    if (open) return;
    const timer = window.setTimeout(close, DIALOG_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [open, close]);

  useEffect(() => close, [close]);

  const error =
    phase === "checkoutError" ||
    phase === "paymentFailed" ||
    confirmation === "unconfirmed" ||
    confirmation === "refunded";
  const message =
    phase === "checkoutError" || phase === "paymentFailed" ? copy[phase] : confirmation && copy[confirmation];
  const notice = message ? (
    <p role={error ? "alert" : "status"} className={error ? "text-sm text-danger" : "text-sm text-muted-foreground"}>
      {message}
    </p>
  ) : null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!open ? notice : null}
      <DialogContent
        aria-describedby={undefined}
        className="flex h-[min(42rem,calc(100dvh-2rem))] w-[min(28rem,calc(100vw-2rem))] max-w-none flex-col gap-0 overflow-hidden rounded-xl bg-surface-inset p-0 ring-0 shadow-none duration-200 sm:max-w-none [&>button]:top-0 [&>button]:right-0 [&>button]:size-12 [&>button]:hover:bg-transparent [&>button]:before:absolute [&>button]:before:top-1/2 [&>button]:before:left-1/2 [&>button]:before:size-8 [&>button]:before:-translate-x-1/2 [&>button]:before:-translate-y-1/2 [&>button]:before:rounded-lg [&>button]:before:bg-transparent [&>button]:before:content-[''] [&>button:hover]:before:bg-surface-hover [&>button>svg]:relative [&>button>svg]:z-10"
      >
        <DialogTitle className="sr-only">
          {summary ? `${copy.modalTitle} ${amountLabel(summary.amount)}` : copy.modalTitle}
        </DialogTitle>
        <div className="mx-auto flex min-h-0 w-full max-w-[28rem] flex-1 flex-col">
          {notice ? <div className="shrink-0 pr-12 pl-4 pt-3 pb-2">{notice}</div> : null}
          {phase === "ready" ? (
            <div className="shrink-0 pr-12 pl-4 pt-3 pb-2">
              <p className="text-base font-medium">{copy.confirmTitle}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{copy.confirmDescription}</p>
            </div>
          ) : null}
          <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
            <div className="relative flex min-h-full flex-1 flex-col">
              <div className="relative min-h-[450px] shrink-0 p-1">
                <div
                  id="paddle-top-up-frame"
                  className="paddle-top-up-frame w-full shrink-0 overflow-hidden rounded-xl"
                />
              </div>
              {showDetails && summary ? (
                <div
                  data-paddle-summary
                  className="mt-auto flex shrink-0 flex-col gap-1 border-t border-border px-4 pt-2 pb-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">{copy.summaryTopUp}</span>
                    <span className="shrink-0 tabular-nums">{formatUSD(summary.amount)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">{copy.summaryFee}</span>
                    <span className="shrink-0 tabular-nums">{formatUSD(summary.feeCents / 100)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">{copy.summaryTax}</span>
                    <span className={liveTotals ? "shrink-0 tabular-nums" : "shrink-0 text-muted-foreground"}>
                      {liveTotals ? formatUSD(liveTotals.taxCents / 100) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-border pt-1.5 text-sm font-medium">
                    <span>{copy.summaryTotal}</span>
                    <span className="shrink-0 tabular-nums">
                      {formatUSD(liveTotals ? liveTotals.totalCents / 100 : summary.amount + summary.feeCents / 100)}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
