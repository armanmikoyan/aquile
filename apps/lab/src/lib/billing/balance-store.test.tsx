import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  beginBalanceRead,
  getLiveBalance,
  resetLiveBalance,
  setLiveBalance,
  useLiveBalance,
} from "@/lib/billing/balance-store";

afterEach(() => {
  resetLiveBalance();
});

describe("live balance store", () => {
  it("seeds from the server balance and accepts newer server snapshots", () => {
    const { result, rerender } = renderHook(({ balance }) => useLiveBalance(balance), {
      initialProps: { balance: 10.54 },
    });

    expect(result.current).toBe(10.54);
    expect(getLiveBalance()).toBe(10.54);

    rerender({ balance: 20.54 });
    expect(result.current).toBe(20.54);

    rerender({ balance: 5 });
    expect(result.current).toBe(5);
  });

  it("updates every consumer immediately", () => {
    const first = renderHook(({ balance }) => useLiveBalance(balance), { initialProps: { balance: 10 } });
    const second = renderHook(({ balance }) => useLiveBalance(balance), { initialProps: { balance: 10 } });

    act(() => setLiveBalance(15));

    expect(getLiveBalance()).toBe(15);
    expect(first.result.current).toBe(15);
    expect(second.result.current).toBe(15);
  });

  it("ignores invalid balances", () => {
    act(() => setLiveBalance(Number.NaN));
    act(() => setLiveBalance(Number.POSITIVE_INFINITY));

    expect(getLiveBalance()).toBeNull();
  });

  it("never synthesizes zero or overwrites the last confirmed balance on an unavailable read", () => {
    const { result, rerender } = renderHook(({ balance }: { balance?: number }) => useLiveBalance(balance), {
      initialProps: {},
    });
    expect(result.current).toBeUndefined();
    expect(getLiveBalance()).toBeNull();
    rerender({ balance: 9 });
    rerender({});
    expect(result.current).toBe(9);
    expect(getLiveBalance()).toBe(9);
  });

  it("preserves debt from the server and later confirmed updates", () => {
    const { result } = renderHook(() => useLiveBalance(-1));
    expect(getLiveBalance()).toBe(-1);
    act(() => setLiveBalance(-0.005));
    expect(result.current).toBe(-0.005);
  });

  it("does not let a remount with the same stale server snapshot undo a confirmed live balance", () => {
    const first = renderHook(({ balance }) => useLiveBalance(balance), { initialProps: { balance: 10 } });
    act(() => setLiveBalance(15));
    first.unmount();

    const next = renderHook(({ balance }) => useLiveBalance(balance), { initialProps: { balance: 10 } });

    expect(next.result.current).toBe(15);
    expect(getLiveBalance()).toBe(15);
  });

  it("allows a newly mounted server snapshot to replace a stale live value", () => {
    const first = renderHook(({ balance }) => useLiveBalance(balance), { initialProps: { balance: 10 } });
    act(() => setLiveBalance(15));
    first.unmount();

    const next = renderHook(({ balance }) => useLiveBalance(balance), { initialProps: { balance: 12 } });

    expect(next.result.current).toBe(12);
    expect(getLiveBalance()).toBe(12);
  });
});

it("discards reads superseded by another consumer, a top-up or sign-out", () => {
  const first = beginBalanceRead();
  const second = beginBalanceRead();
  first(9);
  expect(getLiveBalance()).toBeNull();
  second(8);
  const pending = beginBalanceRead();
  setLiveBalance(12);
  pending(7);
  expect(getLiveBalance()).toBe(12);
  const oldAccount = beginBalanceRead();
  resetLiveBalance();
  oldAccount(10);
  expect(getLiveBalance()).toBeNull();
});
