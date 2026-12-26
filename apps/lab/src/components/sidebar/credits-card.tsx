"use client";

import { useState } from "react";
import { NAVIGATION_ROW, NAVIGATION_ICON } from "@/ui/navigation-row";
import { Link } from "@/components/link";
import { CoinsIcon as Coins } from "@phosphor-icons/react/ssr";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "cn";
import { formatUSD } from "@/lib/billing/money";
import { ACCOUNT_CREDITS_COPY, ACCOUNT_CREDITS_DOTS, BALANCE_RING_FULL_USD } from "./constants";

const MAX_CREDIT_ROWS = 5;
let hasBouncedCreditsDots = false;

export function CreditsCard({ balance, onNavigate }: { balance?: number; onNavigate?: () => void }) {
  const reduceMotion = useReducedMotion() ?? false;
  const [bounceDots] = useState(() => {
    if (typeof window === "undefined" || hasBouncedCreditsDots) return false;
    hasBouncedCreditsDots = true;
    return true;
  });
  const available = balance !== undefined && Number.isFinite(balance);
  const rows = available ? Math.min(MAX_CREDIT_ROWS, Math.max(1, Math.ceil(balance / BALANCE_RING_FULL_USD))) : 0;
  const dotValue = BALANCE_RING_FULL_USD / ACCOUNT_CREDITS_DOTS;

  return (
    <div className="rounded-lg bg-surface-raised p-2.5 max-lg:px-2.25">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-semibold text-foreground">{ACCOUNT_CREDITS_COPY.title}</span>
        <span data-credit-balance className="font-semibold text-foreground tabular-nums">
          {available ? `${formatUSD(balance)} ${ACCOUNT_CREDITS_COPY.left}` : ACCOUNT_CREDITS_COPY.unavailable}
        </span>
      </div>
      <div className="mt-2 flex flex-col gap-1.5" aria-hidden="true">
        {Array.from({ length: rows }, (_rowValue, rowIndex) => {
          const remaining = Math.max(0, (balance ?? 0) - rowIndex * BALANCE_RING_FULL_USD);
          const filled = remaining > 0 ? Math.ceil(Math.min(remaining, BALANCE_RING_FULL_USD) / dotValue) : 0;

          return (
            <div
              key={rowIndex}
              data-credit-row={rowIndex}
              className="grid grid-cols-[repeat(20,minmax(0,1fr))] items-center gap-0.5"
            >
              {Array.from({ length: ACCOUNT_CREDITS_DOTS }, (_dotValue, index) => {
                const isFilled = index < filled;
                const shouldBounce = isFilled && bounceDots && !reduceMotion;

                return (
                  <motion.span
                    key={`${index}-${isFilled ? "filled" : "empty"}-${bounceDots ? "bounce" : "still"}`}
                    data-credit-dot
                    data-filled={isFilled ? "true" : undefined}
                    className={cn(
                      "aspect-square w-1.5 max-w-full justify-self-center rounded-full",
                      isFilled ? "bg-brand" : "bg-foreground/20",
                    )}
                    initial={shouldBounce ? { scale: 0.35, opacity: 0, y: 0 } : false}
                    animate={
                      shouldBounce
                        ? { scale: [0.35, 1.25, 1], opacity: [0, 1, 1], y: [0, -4, 0] }
                        : { scale: 1, opacity: 1, y: 0 }
                    }
                    transition={
                      shouldBounce
                        ? { duration: 0.5, times: [0, 0.55, 1], ease: "easeOut", delay: index * 0.018 }
                        : undefined
                    }
                  />
                );
              })}
            </div>
          );
        })}
      </div>
      <Link
        href="/pricing#top-ups"
        onClick={onNavigate}
        className={cn(
          NAVIGATION_ROW,
          "group mt-3 px-0 outline-none focus-visible:ring-2 focus-visible:ring-foreground",
        )}
      >
        <Coins
          weight="regular"
          strokeWidth={1.8}
          className={cn(NAVIGATION_ICON, "text-brand-secondary")}
          aria-hidden="true"
        />
        <span className="flex-1 text-foreground">{ACCOUNT_CREDITS_COPY.topUp}</span>
        <span className="rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-brand-foreground transition-colors group-hover:bg-brand-hover">
          {ACCOUNT_CREDITS_COPY.action}
        </span>
      </Link>
    </div>
  );
}
