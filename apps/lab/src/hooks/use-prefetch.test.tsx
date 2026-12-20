import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { routerMock } from "@/test/mocks/navigation";
import { usePrefetch, usePrimaryPrefetch } from "./use-prefetch";

type Connection = { saveData?: boolean; effectiveType?: string };

function setConnection(connection: Connection | undefined) {
  Object.defineProperty(navigator, "connection", { configurable: true, value: connection });
}

afterEach(() => {
  delete (navigator as Navigator & { connection?: Connection }).connection;
  routerMock.prefetch.mockReset();
});

describe("usePrefetch", () => {
  it("prefetches on connections that allow it", () => {
    const { result } = renderHook(() => usePrefetch());

    setConnection(undefined);
    act(() => result.current("/create/video"));
    expect(routerMock.prefetch).toHaveBeenCalledWith("/create/video");

    routerMock.prefetch.mockReset();
    setConnection({ saveData: false, effectiveType: "4g" });
    act(() => result.current("/create/image"));
    expect(routerMock.prefetch).toHaveBeenCalledWith("/create/image");
  });

  it("skips prefetching when data saving or the connection is slow", () => {
    const { result } = renderHook(() => usePrefetch());

    for (const connection of [{ saveData: true }, { effectiveType: "slow-2g" }, { effectiveType: "2g" }]) {
      setConnection(connection);
      act(() => result.current("/create/video"));
    }

    expect(routerMock.prefetch).not.toHaveBeenCalled();
  });
});

describe("primary navigation", () => {
  it("warms Home first from another page and cancels pending work on unmount", () => {
    vi.useFakeTimers();
    try {
      const { unmount } = renderHook(() => usePrimaryPrefetch("/pricing"));
      expect(routerMock.prefetch).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(1100));
      expect(routerMock.prefetch).toHaveBeenCalledWith("/");
      unmount();
      act(() => vi.runAllTimers());
      expect(routerMock.prefetch).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
