"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon as ArrowRight, CaretDownIcon as CaretDown } from "@phosphor-icons/react/ssr";
import { RollingNumber } from "@/motion/rolling-number";
import { Button } from "@/ui/button";
import { SegmentedTabs } from "@/ui/segmented-tabs";
import { confirmTopUpCheckout, createTopUpCheckout, fetchTopUpBalance } from "./actions";
import {
  PRICING_COPY,
  TOP_UP_BALANCE_REFRESH_DELAYS_MS,
  TOP_UP_CONFIRM_RETRY_DELAYS_MS,
  TOP_UP_MODES,
} from "./constants";
import { useTopUpEstimate } from "./hooks";
import { PaddleTopUpDialog } from "./paddle-top-up-dialog";
import type { PricingTopUpEstimateProps } from "./types";
import { formatUSDRate } from "@/lib/billing/money";
import { ModelLogo } from "@/components/model/model-logo";
import { ModelPicker } from "@/components/model/model-picker";
import { fireBalanceReward } from "@/components/sidebar/account-spotlight";
import { getLiveBalance, setLiveBalance } from "@/components/sidebar/balance-store";
import { formatDuration } from "@/components/studio/utils";

function wait(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

export function PricingTopUpEstimate({
  videoModels,
  imageModels,
  amount,
  paddleClientToken = "",
  paddleEnvironment,
}: PricingTopUpEstimateProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkout, setCheckout] = useState<{
    transactionId: string;
    checkoutUrl: string;
    amount: number;
    feeCents: number;
  } | null>(null);
  const completedTransaction = useRef<string | null>(null);
  const rewardFired = useRef(false);
  const refreshTimers = useRef<number[]>([]);
  const mountedRef = useRef(true);
  const confirmRun = useRef(0);
  const baselineBalance = useRef<number | null>(null);

  const clearBalanceRefreshes = () => {
    for (const timer of refreshTimers.current) window.clearTimeout(timer);
    refreshTimers.current = [];
  };

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      clearBalanceRefreshes();
    };
  }, []);
  const { mode, setMode, models, selectedModel, rate, capacity, unit, setSelectedSlug } = useTopUpEstimate({
    videoModels,
    imageModels,
    amount,
  });

  const applyConfirmedBalance = (balance: number) => {
    const previous = getLiveBalance();

    setLiveBalance(balance);

    if (rewardFired.current || (previous !== null && previous === balance)) return;

    rewardFired.current = true;
    fireBalanceReward();
  };

  const pollBalanceUntilCredited = (run: number) => {
    clearBalanceRefreshes();

    for (const delay of TOP_UP_BALANCE_REFRESH_DELAYS_MS) {
      refreshTimers.current.push(
        window.setTimeout(() => {
          void fetchTopUpBalance()
            .then((result) => {
              if (!mountedRef.current || confirmRun.current !== run || !result.ok) return;

              const baseline = baselineBalance.current;
              const changed = baseline === null || result.balance !== baseline;

              if (changed) {
                applyConfirmedBalance(result.balance);
                clearBalanceRefreshes();
              }

              return undefined;
            })
            .catch(() => undefined);
        }, delay),
      );
    }
  };

  const confirmTopUp = async (transactionId: string, run: number) => {
    for (const delay of TOP_UP_CONFIRM_RETRY_DELAYS_MS) {
      if (delay > 0) await wait(delay);
      if (!mountedRef.current || confirmRun.current !== run) return;

      let result: Awaited<ReturnType<typeof confirmTopUpCheckout>>;

      try {
        result = await confirmTopUpCheckout(transactionId);
      } catch {
        result = { ok: false, status: 503, message: "The payment could not be confirmed." };
      }

      if (!mountedRef.current || confirmRun.current !== run) return;

      if (result.ok) {
        applyConfirmedBalance(result.balance);
        clearBalanceRefreshes();
        return;
      }

      if (result.status === 400 || result.status === 401 || result.status === 404) break;
    }

    if (mountedRef.current && confirmRun.current === run) pollBalanceUntilCredited(run);
  };

  const topUp = () => {
    setError(null);
    completedTransaction.current = null;
    baselineBalance.current = getLiveBalance();
    rewardFired.current = false;
    confirmRun.current += 1;
    clearBalanceRefreshes();
    startTransition(async () => {
      const result = await createTopUpCheckout(amount);

      if (!result.ok) {
        if (result.status === 401) {
          router.push(`/login?next=${encodeURIComponent("/pricing")}`);
          return;
        }

        setError(result.message);
        return;
      }

      if (!paddleClientToken) {
        window.location.assign(result.checkoutUrl);
        return;
      }

      setCheckout({
        transactionId: result.transactionId,
        checkoutUrl: result.checkoutUrl,
        amount,
        feeCents: result.feeCents,
      });
      setCheckoutOpen(true);
    });
  };

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
      <div>
        <p className="text-sm font-medium">{PRICING_COPY.topUps.custom.calculatorTitle}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {PRICING_COPY.topUps.custom.calculatorDescription}
        </p>
      </div>

      <div className="rounded-lg bg-surface p-3">
        <SegmentedTabs
          value={mode}
          onValueChange={setMode}
          options={TOP_UP_MODES}
          ariaLabel={PRICING_COPY.topUps.custom.modeLabel}
          fullWidth
          className="w-full gap-0"
        />

        <label htmlFor="custom-top-up-model" className="mt-3 block text-xs text-muted-foreground">
          {PRICING_COPY.topUps.custom.modelLabel}
        </label>
        <ModelPicker
          models={models}
          value={selectedModel?.id ?? ""}
          onChange={(id) => {
            const next = models.find((model) => model.id === id);
            if (next) setSelectedSlug(next.slug);
          }}
          side="left"
          align="center"
        >
          <button
            type="button"
            id="custom-top-up-model"
            className="mt-1.5 flex h-9 w-full items-center justify-between gap-1.5 rounded-lg bg-surface-inset py-2 pl-2.5 pr-2 text-xs text-foreground outline-none transition-colors hover:bg-surface-hover focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-surface-hover"
          >
            <span className="flex min-w-0 items-center gap-2">
              <ModelLogo vendor={selectedModel?.vendor ?? null} />
              <span className="truncate">{selectedModel?.displayName ?? ""}</span>
            </span>
            <CaretDown weight="bold" className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </ModelPicker>

        <div className="mt-3 border-t border-border pt-3">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-xs text-muted-foreground">{PRICING_COPY.topUps.custom.estimateLabel}</p>
            <p className="text-[0.9375rem] font-medium leading-none tracking-[-0.02em] tabular-nums">
              <RollingNumber value={capacity} />
              <span className="ml-1 text-xs font-normal tracking-normal text-muted-foreground">{unit}</span>
            </p>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            <span className="tabular-nums">{formatUSDRate(rate)}</span>{" "}
            {mode === "video"
              ? `${PRICING_COPY.rates.perSecond}, ${formatDuration(selectedModel?.example.units ?? 0)} ${PRICING_COPY.rates.each}`
              : PRICING_COPY.rates.perImage}
          </p>
        </div>
      </div>

      <Button type="button" size="cta" onClick={topUp} disabled={pending} className="w-full">
        {pending ? (
          PRICING_COPY.topUps.custom.opening
        ) : (
          <>
            {PRICING_COPY.topUps.custom.topUp}{" "}
            <RollingNumber value={amount} useGrouping prefix={PRICING_COPY.topUps.currency} />
            <ArrowRight weight="bold" className="size-3.5" />
          </>
        )}
      </Button>
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
      <PaddleTopUpDialog
        open={checkoutOpen}
        onOpenChange={(open) => {
          if (open) return;
          setCheckoutOpen(false);
        }}
        amount={checkout?.amount ?? amount}
        feeCents={checkout?.feeCents ?? 0}
        transactionId={checkout?.transactionId ?? null}
        token={paddleClientToken}
        environment={paddleEnvironment}
        onCompleted={() => {
          const current = checkout;
          if (!current || completedTransaction.current === current.transactionId) return;
          completedTransaction.current = current.transactionId;
          confirmRun.current += 1;
          pollBalanceUntilCredited(confirmRun.current);
          void confirmTopUp(current.transactionId, confirmRun.current);
        }}
        onFallback={() => {
          const checkoutUrl = checkout?.checkoutUrl;
          setCheckoutOpen(false);
          if (checkoutUrl) window.location.assign(checkoutUrl);
        }}
      />
    </div>
  );
}
