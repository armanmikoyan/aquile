import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NavigationProgress } from ".";
import {
  FADE_MS,
  HOLD_MS,
  NAVIGATION_SETTLED_EVENT,
  NAVIGATION_START_EVENT,
  SHOW_DELAY_MS,
  nextProgress,
} from "./constants";
import { setPathname } from "@/test/mocks/navigation";

const bar = () => document.querySelector("[data-navigation-progress]") as HTMLElement;

describe("navigation progress", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    setPathname("/");
  });

  it("trickles quickly at first and slows toward the ceiling", () => {
    expect(nextProgress(40)).toBe(44);
    expect(nextProgress(50)).toBe(52);
    expect(nextProgress(70)).toBe(71);
    expect(nextProgress(85)).toBe(85.5);
    expect(nextProgress(94.5)).toBe(95);
    expect(nextProgress(95)).toBe(95);
  });

  it("clears a visible bar when a fast navigation interrupts the previous fade", () => {
    render(<NavigationProgress />);
    act(() => {
      window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
      vi.advanceTimersByTime(SHOW_DELAY_MS);
    });
    expect(bar()).toHaveClass("opacity-100");

    act(() => {
      window.dispatchEvent(new Event(NAVIGATION_SETTLED_EVENT));
      window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
      window.dispatchEvent(new Event(NAVIGATION_SETTLED_EVENT));
      vi.advanceTimersByTime(1000);
    });
    expect(bar()).toHaveClass("opacity-0");
  });

  it("stays hidden on first paint", () => {
    render(<NavigationProgress />);
    expect(bar()).toHaveClass("opacity-0");
  });

  it("shows while a navigation is running", () => {
    render(<NavigationProgress />);
    act(() => {
      window.dispatchEvent(new Event("wildscape:navigation-start"));
    });
    expect(bar()).toHaveClass("opacity-0");

    act(() => {
      vi.advanceTimersByTime(SHOW_DELAY_MS);
    });
    expect(bar()).toHaveClass("opacity-100");
  });

  it("ramps from zero to forty percent before trickling", () => {
    render(<NavigationProgress />);
    const fill = bar().firstElementChild as HTMLElement;

    act(() => {
      window.dispatchEvent(new Event("wildscape:navigation-start"));
    });
    expect(fill.style.transform).toBe("scaleX(0)");

    act(() => {
      vi.advanceTimersByTime(SHOW_DELAY_MS);
    });
    expect(fill.style.transform).toBe("scaleX(0.4)");

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(fill.style.transform).toBe("scaleX(0.44)");
  });

  it("finishes when a link reports its navigation settled", () => {
    render(<NavigationProgress />);
    act(() => {
      window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
      vi.advanceTimersByTime(SHOW_DELAY_MS);
    });
    expect(bar()).toHaveClass("opacity-100");

    // A query-only link never changes the pathname; the settle still ends it.
    act(() => {
      window.dispatchEvent(new Event(NAVIGATION_SETTLED_EVENT));
      vi.advanceTimersByTime(HOLD_MS + FADE_MS + 50);
    });
    expect(bar()).toHaveClass("opacity-0");
  });

  it("ignores plain clicks; links report through their pending state", () => {
    render(<NavigationProgress />);
    const link = document.createElement("a");
    link.href = "/pricing";
    document.body.appendChild(link);

    act(() => {
      link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      vi.advanceTimersByTime(SHOW_DELAY_MS);
    });

    expect(bar()).toHaveClass("opacity-0");
    link.remove();
  });

  it("ignores query-only history steps", () => {
    render(<NavigationProgress />);

    act(() => {
      window.history.pushState({}, "", "/?q=forest");
      window.dispatchEvent(new PopStateEvent("popstate"));
      vi.advanceTimersByTime(SHOW_DELAY_MS);
    });

    expect(bar()).toHaveClass("opacity-0");
    window.history.pushState({}, "", "/");
  });

  it("ignores hash-only history changes", () => {
    render(<NavigationProgress />);

    act(() => {
      window.history.pushState({}, "", "#model-rates");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(bar()).toHaveClass("opacity-0");
    window.history.pushState({}, "", "/");
  });

  it("never flashes for a navigation that settles immediately", () => {
    const { rerender } = render(<NavigationProgress />);
    act(() => {
      window.dispatchEvent(new Event("wildscape:navigation-start"));
      vi.advanceTimersByTime(SHOW_DELAY_MS - 20);
    });

    setPathname("/pricing");
    rerender(<NavigationProgress />);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(bar()).toHaveClass("opacity-0");
  });

  it("hides again once the route settles", () => {
    const { rerender } = render(<NavigationProgress />);
    act(() => {
      window.dispatchEvent(new Event("wildscape:navigation-start"));
      vi.advanceTimersByTime(SHOW_DELAY_MS);
    });
    expect(bar()).toHaveClass("opacity-100");

    setPathname("/pricing");
    rerender(<NavigationProgress />);

    act(() => {
      vi.advanceTimersByTime(HOLD_MS + FADE_MS + 50);
    });

    expect(bar()).toHaveClass("opacity-0");
  });
});
