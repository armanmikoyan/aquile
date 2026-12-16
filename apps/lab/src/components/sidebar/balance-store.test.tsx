import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { addLiveBalance, getLiveBalance, resetLiveBalance, setLiveBalance, useLiveBalance } from "./balance-store";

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

  it("updates every consumer immediately and adds an optimistic top-up", () => {
    const first = renderHook(({ balance }) => useLiveBalance(balance), { initialProps: { balance: 10 } });
    const second = renderHook(({ balance }) => useLiveBalance(balance), { initialProps: { balance: 10 } });

    act(() => addLiveBalance(5));

    expect(getLiveBalance()).toBe(15);
    expect(first.result.current).toBe(15);
    expect(second.result.current).toBe(15);
  });

  it("ignores invalid balances and skips optimistic add without a seeded balance", () => {
    act(() => addLiveBalance(5));
    expect(getLiveBalance()).toBeNull();

    act(() => setLiveBalance(10));
    act(() => addLiveBalance(Number.NaN));
    act(() => setLiveBalance(-1));

    expect(getLiveBalance()).toBe(10);
  });

  it("does not let a remount with the same stale server snapshot undo an optimistic top-up", () => {
    const first = renderHook(({ balance }) => useLiveBalance(balance), { initialProps: { balance: 10 } });
    act(() => addLiveBalance(5));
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
