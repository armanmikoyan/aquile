import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NAVIGATION_SETTLED_EVENT, NAVIGATION_START_EVENT } from "@/components/navigation-progress/constants";
import { routerMock } from "@/test/mocks/navigation";
import { Link, LoginContext } from ".";

const status = vi.hoisted(() => ({ pending: false }));

vi.mock("next/link", async () => {
  const ReactModule = await import("react");
  return {
    __esModule: true,
    default: ({
      href,
      children,
      prefetch: _prefetch,
      ...rest
    }: {
      prefetch?: boolean;
      href: string;
      children: React.ReactNode;
    }) => ReactModule.createElement("a", { ...rest, href }, children),
    useLinkStatus: () => ({ pending: status.pending }),
  };
});

describe("Link", () => {
  it("opens sign-in in place with the original return destination", () => {
    const open = vi.fn();
    render(
      <LoginContext.Provider value={open}>
        <Link href="/login?next=%2Fstudio%2Fvideo">Get started</Link>
      </LoginContext.Provider>,
    );
    expect(fireEvent.click(screen.getByRole("link"))).toBe(false);
    expect(open).toHaveBeenCalledWith("/studio/video");
  });
  afterEach(() => {
    status.pending = false;
  });

  it("warms a route once across hover and focus", () => {
    render(<Link href="/assets">Library</Link>);
    const link = screen.getByRole("link");
    expect(routerMock.prefetch).not.toHaveBeenCalled();
    fireEvent.mouseEnter(link);
    fireEvent.focus(link);
    expect(routerMock.prefetch).toHaveBeenCalledTimes(1);
  });

  it("renders a plain anchor with its children", () => {
    render(<Link href="/pricing">Pricing</Link>);
    expect(screen.getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "/pricing");
  });

  it("reports a pending navigation, then its settle", () => {
    const events: string[] = [];
    const record = (event: Event) => events.push(event.type);
    window.addEventListener(NAVIGATION_START_EVENT, record);
    window.addEventListener(NAVIGATION_SETTLED_EVENT, record);

    const { rerender } = render(<Link href="/pricing">Pricing</Link>);
    expect(events).toEqual([]);

    status.pending = true;
    rerender(<Link href="/pricing">Pricing</Link>);
    status.pending = false;
    rerender(<Link href="/pricing">Pricing</Link>);

    expect(events).toEqual([NAVIGATION_START_EVENT, NAVIGATION_SETTLED_EVENT]);
    window.removeEventListener(NAVIGATION_START_EVENT, record);
    window.removeEventListener(NAVIGATION_SETTLED_EVENT, record);
  });

  it("leaves the finish to the route commit when it unmounts mid-navigation", () => {
    const settled = vi.fn();
    window.addEventListener(NAVIGATION_SETTLED_EVENT, settled);

    status.pending = true;
    const { unmount } = render(<Link href="/pricing">Pricing</Link>);
    unmount();

    expect(settled).not.toHaveBeenCalled();
    window.removeEventListener(NAVIGATION_SETTLED_EVENT, settled);
  });

  it("starts the bar on a path-changing click even when the link unmounts immediately", () => {
    const started = vi.fn();
    window.addEventListener(NAVIGATION_START_EVENT, started);

    const { unmount, getByRole } = render(<Link href="/pricing">Pricing</Link>);
    fireEvent.click(getByRole("link", { name: "Pricing" }));
    unmount();

    expect(started).toHaveBeenCalledTimes(1);
    window.removeEventListener(NAVIGATION_START_EVENT, started);
  });

  it("does not start the bar for same-path query changes", () => {
    const started = vi.fn();
    window.addEventListener(NAVIGATION_START_EVENT, started);
    const path = window.location.pathname;

    render(<Link href={`${path}?preset=instrumental`}>Task</Link>);
    fireEvent.click(screen.getByRole("link", { name: "Task" }));

    expect(started).not.toHaveBeenCalled();
    window.removeEventListener(NAVIGATION_START_EVENT, started);
  });
});
