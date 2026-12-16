import { cn } from "cn";
import { BALANCE_RING_FULL_USD } from "./constants";

export function balanceFraction(balance: number): number {
  if (!Number.isFinite(balance) || balance <= 0) return 0;

  return Math.min(1, balance / BALANCE_RING_FULL_USD);
}

export function BalanceRing({ balance, className }: { balance: number; className?: string }) {
  const offset = 100 - balanceFraction(balance) * 100;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 36"
      className={cn(
        "pointer-events-none absolute left-1/2 top-1/2 size-[120%] -translate-x-1/2 -translate-y-1/2 -rotate-90",
        className,
      )}
    >
      <circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" strokeWidth="2" className="text-surface-hover" />
      <circle
        data-balance-ring
        cx="18"
        cy="18"
        r="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray={100}
        strokeDashoffset={offset}
        style={{ strokeDashoffset: offset }}
        className="text-brand transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
      />
    </svg>
  );
}
