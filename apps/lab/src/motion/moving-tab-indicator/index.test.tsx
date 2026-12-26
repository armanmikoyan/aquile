import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MovingTabIndicator, useMovingTabIndicator } from ".";

const motionState = vi.hoisted(() => ({ reduce: false }));

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return { ...actual, useReducedMotion: () => motionState.reduce };
});

function makeRect(left: number, width: number): DOMRect {
  return {
    left,
    top: 0,
    width,
    height: 36,
    right: left + width,
    bottom: 36,
    x: left,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect;
}

function IndicatorHarness({
  activeKey,
  attach = true,
  activeState = "active",
}: {
  activeKey: string | null;
  attach?: boolean;
  activeState?: "active" | "inactive";
}) {
  const { containerRef, rect } = useMovingTabIndicator(activeKey);
  return (
    <div ref={attach ? containerRef : undefined} data-testid="rail">
      <button type="button" data-state={activeKey === "a" ? activeState : "inactive"}>
        A
      </button>
      <button type="button" data-state={activeKey === "b" ? activeState : "inactive"}>
        B
      </button>
      <output data-testid="rect">{rect ? `${rect.x}:${rect.width}` : "none"}</output>
    </div>
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  motionState.reduce = false;
});

describe("useMovingTabIndicator", () => {
  it("measures the active tab and follows changes and resizes", () => {
    const layout = {
      a: makeRect(104, 80),
      b: makeRect(188, 90),
    };
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.dataset.testid === "rail") return makeRect(100, 300);
      if (this.textContent === "A") return layout.a;
      if (this.textContent === "B") return layout.b;
      return makeRect(0, 0);
    });

    const view = render(<IndicatorHarness activeKey="a" />);
    expect(view.getByTestId("rect")).toHaveTextContent("4:80");

    view.rerender(<IndicatorHarness activeKey="b" />);
    expect(view.getByTestId("rect")).toHaveTextContent("88:90");

    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(view.getByTestId("rect")).toHaveTextContent("88:90");

    layout.b = makeRect(188, 96);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(view.getByTestId("rect")).toHaveTextContent("88:96");
  });

  it("clears the indicator without an attached rail, active key or target", () => {
    const view = render(<IndicatorHarness activeKey="a" attach={false} />);
    expect(view.getByTestId("rect")).toHaveTextContent("none");

    view.rerender(<IndicatorHarness activeKey={null} />);
    expect(view.getByTestId("rect")).toHaveTextContent("none");

    view.rerender(<IndicatorHarness activeKey="a" activeState="inactive" />);
    expect(view.getByTestId("rect")).toHaveTextContent("none");
  });
});

describe("MovingTabIndicator", () => {
  it("renders only with a measured rect and supports reduced motion", () => {
    const view = render(<MovingTabIndicator rect={null} />);
    expect(view.container.querySelector('[data-slot="tab-indicator"]')).toBeNull();

    view.rerender(<MovingTabIndicator rect={{ x: 12, width: 80 }} />);
    expect(view.container.querySelector('[data-slot="tab-indicator"]')).toHaveClass("bg-surface-hover");

    motionState.reduce = true;
    view.rerender(<MovingTabIndicator rect={{ x: 20, width: 90 }} />);
    expect(view.container.querySelector('[data-slot="tab-indicator"]')).toBeInTheDocument();
  });
});
