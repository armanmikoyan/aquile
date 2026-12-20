"use client";

import { useEffect, useRef, useState } from "react";
import { CheckoutEventNames, type Paddle, type PaddleEventData } from "@paddle/paddle-js";
import { Dialog, DialogContent, DialogTitle } from "@/ui/dialog";
import { PRICING_COPY } from "./constants";
import { closePaddleCheckout, initializePaddleCheckout, openPaddleCheckout, paddleCheckoutTotals } from "./paddle";
import type { PaddleEnvironment } from "./types";
import { amountLabel, formatUSD } from "@/lib/billing/money";

type PaddleTopUpDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  amount: number;
  feeCents: number;
  transactionId: string | null;
  token: string;
  environment?: PaddleEnvironment;
  onCompleted: () => void;
  onFallback: () => void;
};

const DIALOG_EXIT_MS = 200;

export function PaddleTopUpDialog({
  open,
  onOpenChange,
  amount,
  feeCents,
  transactionId,
  token,
  environment,
  onCompleted,
  onFallback,
}: PaddleTopUpDialogProps) {
  const callbacks = useRef({ onCompleted, onFallback });
  const paddlePromise = useRef<Promise<Paddle | undefined> | null>(null);
  const paddle = useRef<Paddle | null>(null);
  const transactionRef = useRef<string | null>(transactionId);
  const wasOpenRef = useRef(false);
  const [completedTransaction, setCompletedTransaction] = useState<string | null>(null);
  const [processingTransaction, setProcessingTransaction] = useState<string | null>(null);
  const [totals, setTotals] = useState<{ transactionId: string; taxCents: number; totalCents: number } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const completed = transactionId !== null && completedTransaction === transactionId;
  const processing = transactionId !== null && processingTransaction === transactionId;
  const liveTotals = transactionId !== null && totals?.transactionId === transactionId ? totals : null;

  useEffect(() => {
    callbacks.current = { onCompleted, onFallback };
  }, [onCompleted, onFallback]);

  useEffect(() => {
    transactionRef.current = transactionId;
  }, [transactionId]);

  useEffect(() => {
    if (!open || !transactionId) return;

    let cancelled = false;

    const handleEvent = (event: PaddleEventData) => {
      const currentTransaction = transactionRef.current;

      if (!currentTransaction) return;

      const nextTotals = paddleCheckoutTotals(event);

      if (nextTotals) setTotals({ transactionId: currentTransaction, ...nextTotals });

      if (event.name === CheckoutEventNames.CHECKOUT_PAYMENT_INITIATED) {
        setProcessingTransaction(currentTransaction);
      }

      if (
        event.name === CheckoutEventNames.CHECKOUT_FAILED ||
        event.name === CheckoutEventNames.CHECKOUT_ERROR ||
        event.name === CheckoutEventNames.CHECKOUT_PAYMENT_FAILED ||
        event.name === CheckoutEventNames.CHECKOUT_PAYMENT_ERROR
      ) {
        setProcessingTransaction(null);
      }

      if (event.name === CheckoutEventNames.CHECKOUT_COMPLETED) {
        setProcessingTransaction(null);
        callbacks.current.onCompleted();
        setCompletedTransaction(currentTransaction);
      }
    };

    const ensurePaddle = () => {
      if (!paddlePromise.current) {
        paddlePromise.current = initializePaddleCheckout({
          token,
          ...(environment ? { environment } : {}),
          onEvent: handleEvent,
        }).catch((error: unknown) => {
          paddlePromise.current = null;
          throw error;
        });
      }

      return paddlePromise.current;
    };

    ensurePaddle()
      .then((instance) => {
        if (cancelled) return undefined;

        if (!instance) {
          callbacks.current.onFallback();
          return undefined;
        }

        paddle.current = instance;
        transactionRef.current = transactionId;

        if (!openPaddleCheckout(instance, transactionId) && !cancelled) {
          callbacks.current.onFallback();
        }

        return undefined;
      })
      .catch(() => {
        if (!cancelled) callbacks.current.onFallback();
        return undefined;
      });

    return () => {
      cancelled = true;
    };
  }, [environment, open, transactionId, token]);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      return;
    }
    if (!wasOpenRef.current) return;

    wasOpenRef.current = false;
    const timer = window.setTimeout(() => {
      closePaddleCheckout(paddle.current);
      paddle.current = null;
    }, DIALOG_EXIT_MS);

    return () => window.clearTimeout(timer);
  }, [open]);

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="flex h-[min(42rem,calc(100dvh-2rem))] w-[min(28rem,calc(100vw-2rem))] max-w-none flex-col gap-0 overflow-hidden rounded-xl bg-surface-inset p-0 ring-0 shadow-none duration-200 sm:max-w-none [&>button]:top-0 [&>button]:right-0 [&>button]:size-12 [&>button]:hover:bg-transparent [&>button]:before:absolute [&>button]:before:top-1/2 [&>button]:before:left-1/2 [&>button]:before:size-8 [&>button]:before:-translate-x-1/2 [&>button]:before:-translate-y-1/2 [&>button]:before:rounded-lg [&>button]:before:bg-transparent [&>button]:before:content-[''] [&>button:hover]:before:bg-surface-hover [&>button>svg]:relative [&>button>svg]:z-10"
      >
        <DialogTitle className="sr-only">{`${PRICING_COPY.topUps.custom.modalTitle} ${amountLabel(amount)}`}</DialogTitle>
        <div className="mx-auto flex min-h-0 w-full max-w-[28rem] flex-1 flex-col">
          {!processing && !completed ? (
            <div className="shrink-0 pr-12 pl-4 pt-3 pb-2">
              <p className="text-base font-medium">{PRICING_COPY.topUps.custom.confirmTitle}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{PRICING_COPY.topUps.custom.confirmDescription}</p>
            </div>
          ) : null}
          <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
            <div className="relative flex min-h-full flex-1 flex-col">
              <div className="relative min-h-[450px] shrink-0 p-1">
                <div
                  id="paddle-top-up-frame"
                  ref={frameRef}
                  className="paddle-top-up-frame w-full shrink-0 overflow-hidden rounded-xl"
                />
              </div>
              {!processing && !completed ? (
                <div
                  data-paddle-summary
                  className="mt-auto flex shrink-0 flex-col gap-1 border-t border-border px-4 pt-2 pb-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">{PRICING_COPY.topUps.custom.summaryTopUp}</span>
                    <span className="shrink-0 tabular-nums">{formatUSD(amount)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">{PRICING_COPY.topUps.custom.summaryFee}</span>
                    <span className="shrink-0 tabular-nums">{formatUSD(feeCents / 100)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">{PRICING_COPY.topUps.custom.summaryTax}</span>
                    <span className={liveTotals ? "shrink-0 tabular-nums" : "shrink-0 text-muted-foreground"}>
                      {liveTotals ? formatUSD(liveTotals.taxCents / 100) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-border pt-1.5 text-sm font-medium">
                    <span>{PRICING_COPY.topUps.custom.summaryTotal}</span>
                    <span className="shrink-0 tabular-nums">
                      {formatUSD(liveTotals ? liveTotals.totalCents / 100 : amount + feeCents / 100)}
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
