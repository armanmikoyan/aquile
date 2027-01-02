import "@/test/mocks/session";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Sidebar } from ".";
import { getLiveBalance, resetLiveBalance, setLiveBalance } from "@/lib/billing/balance-store";
import { MobileSidebar } from "./mobile-sidebar";
import { TooltipProvider } from "@/ui/tooltip";
import { fetchMock } from "@/test/mocks/fetch";
import { routerMock, setPathname } from "@/test/mocks/navigation";
import { reloadPage } from "@/components/auth/utils";

vi.mock("@/components/auth/utils", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/auth/utils")>()),
  reloadPage: vi.fn(),
}));

function renderSidebar(expanded: boolean, onToggle: () => void = vi.fn()) {
  return render(
    <TooltipProvider>
      <Sidebar expanded={expanded} onToggle={onToggle} balance={10.54} />
    </TooltipProvider>,
  );
}

function renderDrawer(open = true) {
  const onOpenChange = vi.fn();
  const ui = (isOpen: boolean) => (
    <TooltipProvider>
      <MobileSidebar open={isOpen} onOpenChange={onOpenChange} balance={10.54} />
    </TooltipProvider>
  );

  // Mount closed, then open: that is how the shell uses it, and it mirrors a
  // real user tap rather than a drawer that starts open on first paint.
  const utils = render(ui(false));
  if (open) utils.rerender(ui(true));

  return {
    ...utils,
    onOpenChange,
    rerender: (next: boolean) => utils.rerender(ui(next)),
  };
}

const railNavLinks = () => within(screen.getByRole("navigation", { name: "Studio" })).getAllByRole("link");

function mockSession(email = "arman@aquile.ai", avatarUrl: string | null = null) {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify({ user: { id: "user-1", email, avatarUrl } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }),
  );
}

afterEach(() => {
  resetLiveBalance();
});

describe("sidebar rail", () => {
  it.each([true, false])(
    "uses the brand color for the selected pricing link and the marker centered (expanded %s)",
    (expanded) => {
      setPathname("/pricing");
      renderSidebar(expanded);
      const link = screen.getByRole("link", { name: "Pricing", current: "page" });
      expect(link).toHaveClass("text-brand", "hover:text-brand");
      expect(link.querySelector("svg")).not.toHaveClass("text-brand-secondary");
      expect(link.parentElement?.querySelector("span.bg-brand")).toHaveClass("inset-y-marker");
    },
  );

  it("lists the primary destinations", () => {
    renderSidebar(false);
    const hrefs = railNavLinks().map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["/create/video", "/explore", "/assets", "/favorites"]);
  });

  it("fades the labels out when collapsed and back in when expanded", () => {
    const { unmount } = renderSidebar(false);
    expect(screen.getByRole("link", { name: "Assets" })).toBeInTheDocument();
    // The label stays mounted so the rail can fade it instead of snapping.
    expect(screen.getByText("Assets")).toHaveClass("opacity-0");
    unmount();

    renderSidebar(true);
    expect(screen.getByText("Assets")).toHaveClass("opacity-100");
    expect(screen.getByText("Favorites")).toHaveClass("opacity-100");
  });

  it("keeps pricing and help in the rail but not the settings page", () => {
    renderSidebar(true);
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("/pricing");
    expect(hrefs).toContain("/help");
    expect(hrefs).not.toContain("/settings/account");
  });

  it("gives the pricing icon a single brand stroke and leaves help neutral", () => {
    renderSidebar(true);

    const pricing = screen.getByRole("link", { name: "Pricing" });
    const gem = pricing.querySelector("svg");
    expect(gem).toBeInTheDocument();
    expect(gem).toHaveClass("text-brand-secondary");
    expect(gem?.getAttribute("class")).not.toContain("stroke-brand");

    const helpIcon = screen.getByRole("link", { name: "Help" }).querySelector("svg");
    expect(helpIcon).not.toHaveClass("text-brand-secondary");
  });

  it("marks the current section", () => {
    setPathname("/assets");
    renderSidebar(true);
    expect(screen.getByRole("link", { name: "Assets" })).toHaveClass("bg-surface-inset");
    expect(screen.getByRole("link", { name: "Explore" })).not.toHaveClass("bg-surface-inset");
  });

  it("treats every create route as the create destination", () => {
    setPathname("/create/image");
    renderSidebar(true);
    expect(screen.getByRole("link", { name: "Create" })).toHaveClass("bg-surface-inset");
  });

  it("hands the expand control back to the shell", async () => {
    const onToggle = vi.fn();
    renderSidebar(false, onToggle);
    await userEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("links to the composer from the new generation call to action", () => {
    renderSidebar(true);
    expect(screen.getByRole("link", { name: /New generation/ })).toHaveAttribute("href", "/create/video");
  });
});

describe("sidebar profile menu", () => {
  it("shows failed balance reads as unavailable until a confirmed balance arrives", async () => {
    mockSession();
    render(
      <TooltipProvider>
        <Sidebar expanded onToggle={vi.fn()} />
      </TooltipProvider>,
    );
    const trigger = await screen.findByRole("button", { name: "Account menu" });
    expect(trigger.querySelector("[data-balance-ring]")).toBeNull();
    await userEvent.hover(trigger);
    const menu = await screen.findByRole("menu");
    expect(menu.querySelector("[data-credit-balance]")).toHaveTextContent("Unavailable");
    expect(getLiveBalance()).toBeNull();

    act(() => setLiveBalance(0));
    expect(menu.querySelector("[data-credit-balance]")).toHaveTextContent("$0.00 left");
    expect(trigger.querySelector("[data-balance-ring]")).toBeInTheDocument();
  });

  it("keeps the credits, top up and settings inside the profile", async () => {
    mockSession();
    renderSidebar(true);
    expect(await screen.findByText("arman@aquile.ai")).toBeInTheDocument();
    await userEvent.hover(screen.getByRole("button", { name: "Account menu" }));

    const menu = await screen.findByRole("menu");
    expect(within(menu).getByText("Account")).toBeInTheDocument();
    expect(within(menu).getByText("arman@aquile.ai")).toBeInTheDocument();
    expect(within(menu).queryByText("Arman Mikoyan")).not.toBeInTheDocument();
    expect(within(menu).getByText("Credits")).toBeInTheDocument();
    const balance = menu.querySelector("[data-credit-balance]");
    expect(balance).toHaveClass("font-semibold", "text-foreground");
    expect(balance).toHaveTextContent("$10.54 left");
    expect(menu.querySelectorAll("[data-credit-dot]")).toHaveLength(20);
    expect(menu.querySelectorAll('[data-credit-dot][data-filled="true"]')).toHaveLength(1);
    expect(menu.querySelector('[data-credit-dot]:not([data-filled="true"])')).toHaveClass("bg-foreground/20");

    const topUp = within(menu).getByRole("link", { name: /Top up credit/ });
    expect(topUp).toHaveAttribute("href", "/pricing#top-ups");
    expect(topUp).toHaveTextContent("Get");

    expect(within(menu).getByRole("menuitem", { name: "Settings" })).toHaveAttribute("href", "/settings/account");
    expect(within(menu).getByRole("menuitem", { name: /Sign out/ })).toBeInTheDocument();
  });

  it("draws a balance ring around the account avatar", async () => {
    mockSession();
    renderSidebar(true);

    const trigger = await screen.findByRole("button", { name: "Account menu" });
    const avatar = trigger.querySelector("[data-account-avatar]");
    const ring = trigger.querySelector("[data-balance-ring]");

    expect(avatar).toHaveAttribute("data-balance", "10.54");
    expect(ring).toBeInTheDocument();
    expect(parseFloat(ring?.getAttribute("stroke-dashoffset") ?? "")).toBeCloseTo(98.95, 1);
  });

  it("adds a colored row for each $1,000 and fills new dots when the balance changes", async () => {
    mockSession();
    const ui = (balance: number) => (
      <TooltipProvider>
        <Sidebar expanded onToggle={vi.fn()} balance={balance} />
      </TooltipProvider>
    );
    const { rerender } = render(ui(10.54));
    await screen.findByText("arman@aquile.ai");
    await userEvent.hover(screen.getByRole("button", { name: "Account menu" }));

    const menu = await screen.findByRole("menu");
    expect(menu.querySelectorAll("[data-credit-row]")).toHaveLength(1);

    rerender(ui(1100.54));

    await waitFor(() =>
      expect(screen.getByRole("menu").querySelector("[data-credit-balance]")).toHaveTextContent("$1,100.54 left"),
    );
    const rows = screen.getByRole("menu").querySelectorAll("[data-credit-row]");
    expect(rows).toHaveLength(2);
    expect(rows[0]?.querySelectorAll('[data-filled="true"]')).toHaveLength(20);
    expect(rows[0]?.querySelector('[data-filled="true"]')).toHaveClass("bg-brand");
    expect(rows[1]?.querySelectorAll('[data-filled="true"]')).toHaveLength(3);
    expect(rows[1]?.querySelector('[data-filled="true"]')).toHaveClass("bg-brand");
  });

  it("caps the credit dots at five rows for large balances", async () => {
    mockSession();
    render(
      <TooltipProvider>
        <Sidebar expanded onToggle={vi.fn()} balance={9_000} />
      </TooltipProvider>,
    );
    await screen.findByText("arman@aquile.ai");
    await userEvent.hover(screen.getByRole("button", { name: "Account menu" }));

    const menu = await screen.findByRole("menu");
    expect(menu.querySelectorAll("[data-credit-row]")).toHaveLength(5);
    expect(menu.querySelectorAll("[data-credit-dot]")).toHaveLength(100);
    expect(menu.querySelectorAll('[data-credit-dot][data-filled="true"]')).toHaveLength(100);
  });

  it("updates the account credits immediately when the live balance changes", async () => {
    mockSession();
    renderSidebar(true);
    await screen.findByText("arman@aquile.ai");
    await userEvent.hover(screen.getByRole("button", { name: "Account menu" }));

    expect(screen.getByRole("menu").querySelector("[data-credit-balance]")).toHaveTextContent("$10.54 left");

    act(() => setLiveBalance(1_100.54));

    await waitFor(() =>
      expect(screen.getByRole("menu").querySelector("[data-credit-balance]")).toHaveTextContent("$1,100.54 left"),
    );
    const rows = screen.getByRole("menu").querySelectorAll("[data-credit-row]");
    expect(rows).toHaveLength(2);
    expect(rows[1]?.querySelectorAll('[data-filled="true"]')).toHaveLength(3);
    for (const dot of screen.getByRole("menu").querySelectorAll('[data-credit-dot][data-filled="true"]')) {
      expect(dot).toHaveClass("bg-brand");
    }
  });

  it("shows the stored avatar instead of the placeholder mark", async () => {
    const face = "https://avatars.githubusercontent.com/u/1?v=4";
    mockSession("arman@aquile.ai", face);
    renderSidebar(true);

    const trigger = await screen.findByRole("button", { name: "Account menu" });

    expect(trigger.querySelector("img")).toHaveAttribute("src", face);
    expect(trigger.querySelector("[data-avatar-placeholder]")).not.toBeInTheDocument();
  });

  it("falls back to the gradient mark for an email-code account", async () => {
    mockSession();
    renderSidebar(true);

    const trigger = await screen.findByRole("button", { name: "Account menu" });

    expect(trigger.querySelector("img")).not.toBeInTheDocument();
    expect(trigger.querySelector("[data-avatar-placeholder]")).toBeInTheDocument();
  });

  it("opens the profile on hover without a row highlight", async () => {
    mockSession();
    renderSidebar(true);
    const trigger = await screen.findByRole("button", { name: "Account menu" });

    fireEvent.pointerEnter(trigger);
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    expect(trigger).not.toHaveClass("hover:bg-surface-inset");
  });

  it("links to login without a session", async () => {
    renderSidebar(true);

    expect(await screen.findByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(screen.queryByRole("button", { name: "Account menu" })).not.toBeInTheDocument();
  });

  it("returns to the current page after login", async () => {
    setPathname("/assets");
    renderSidebar(true);

    expect(await screen.findByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login?next=%2Fassets");
  });

  it("shows a neutral placeholder while the session is loading", async () => {
    let settle!: (response: Response) => void;
    fetchMock.mockImplementationOnce(() => new Promise<Response>((resolve) => (settle = resolve)));
    renderSidebar(true);

    expect(screen.queryByRole("button", { name: "Account menu" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();

    // `loadSession` dedupes requests module-wide, so a promise left hanging
    // here would starve every later test in this file. Let it settle.
    await act(async () => {
      settle(
        new Response(JSON.stringify({ user: null }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );
    });
  });

  it("signs out through the BFF and reloads the current public page", async () => {
    setPathname("/assets");
    mockSession();
    renderSidebar(true);
    await screen.findByText("arman@aquile.ai");
    await userEvent.hover(screen.getByRole("button", { name: "Account menu" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /Sign out/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/auth/session", { method: "DELETE" }));
    expect(reloadPage).toHaveBeenCalledOnce();
    expect(routerMock.replace).not.toHaveBeenCalled();
    expect(await screen.findByRole("link", { name: "Log in" })).toBeInTheDocument();
  });

  it("shows the same entries from the collapsed rail", async () => {
    mockSession();
    renderSidebar(false);
    await userEvent.hover(await screen.findByRole("button", { name: "Account menu" }));

    const menu = await screen.findByRole("menu");
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent?.trim()),
    ).toEqual(["Settings", "Sign out"]);
    expect(menu.querySelector("[data-credit-balance]")).toHaveTextContent("$10.54 left");
  });

  it("never mentions credits without a session", () => {
    renderSidebar(true);
    expect(screen.queryByText(/credit/i)).not.toBeInTheDocument();
  });
});

describe("mobile drawer", () => {
  it("preserves a missing balance through the inline account panel", async () => {
    mockSession();
    const drawer = (open: boolean) => (
      <TooltipProvider>
        <MobileSidebar open={open} onOpenChange={vi.fn()} />
      </TooltipProvider>
    );
    const { rerender } = render(drawer(false));
    rerender(drawer(true));
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(await within(dialog).findByRole("button", { name: "Account menu" }));
    const account = await screen.findByRole("dialog", { name: "Account menu" });
    expect(account.querySelector("[data-credit-balance]")).toHaveTextContent("Unavailable");
    expect(account.querySelector("[data-credit-row]")).toBeNull();
    expect(getLiveBalance()).toBeNull();
  });

  it("renders as a modal dialog with the full navigation", async () => {
    renderDrawer(true);
    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByRole("link", { name: "Create" })).toBeVisible();
    expect(within(dialog).getByRole("link", { name: "Assets" })).toBeVisible();
    expect(within(dialog).getByRole("link", { name: /New generation/ })).toBeInTheDocument();
  });

  it("closes from its unexpand control", async () => {
    const { onOpenChange } = renderDrawer(true);
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Close navigation" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("closes on escape", () => {
    const { onOpenChange } = renderDrawer(true);
    expect(onOpenChange).not.toHaveBeenCalled();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("reveals the account sheet", async () => {
    mockSession();
    renderDrawer(true);
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Account menu" }));

    const panel = await screen.findByRole("dialog", { name: "Account menu" });
    expect(within(panel).getByText("Credits")).toBeInTheDocument();
    expect(panel.querySelector("[data-credit-balance]")).toHaveTextContent("$10.54 left");
    expect(within(panel).getByRole("link", { name: /Top up credit/ })).toHaveAttribute("href", "/pricing#top-ups");
    expect(within(panel).getByRole("link", { name: "Settings" })).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: /Sign out/ })).toBeVisible();
  });

  it("closes the inline account on escape", async () => {
    mockSession();
    renderDrawer(true);
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Account menu" }));
    expect(await screen.findByRole("link", { name: /Top up credit/ })).toBeVisible();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("link", { name: /Top up credit/ })).not.toBeInTheDocument());
  });

  it("closes the inline account when the page is tapped elsewhere", async () => {
    mockSession();
    renderDrawer(true);
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Account menu" }));
    expect(await screen.findByRole("link", { name: /Top up credit/ })).toBeVisible();

    fireEvent.pointerDown(document.body, { pointerType: "touch" });
    fireEvent.pointerUp(document.body, { pointerType: "touch" });
    fireEvent.click(document.body);
    await waitFor(() => expect(screen.queryByRole("link", { name: /Top up credit/ })).not.toBeInTheDocument());
  });

  it("links to login without a session", async () => {
    renderDrawer(true);
    const dialog = await screen.findByRole("dialog");

    expect(await within(dialog).findByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(within(dialog).queryByRole("button", { name: "Account menu" })).not.toBeInTheDocument();
  });

  it("returns to the current page after login", async () => {
    setPathname("/assets");
    renderDrawer(true);
    const dialog = await screen.findByRole("dialog");

    expect(await within(dialog).findByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?next=%2Fassets",
    );
  });

  it("does not render when closed", () => {
    renderDrawer(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("collapsed rail tooltip", () => {
  it("names an icon-only destination on hover", async () => {
    renderSidebar(false);
    await userEvent.hover(screen.getByRole("link", { name: "Assets" }));

    expect(await screen.findByRole("tooltip")).toHaveTextContent("Assets");
  });

  it("names the signed-out account action on hover", async () => {
    renderSidebar(false);
    await userEvent.hover(await screen.findByRole("link", { name: "Log in" }));

    expect(await screen.findByRole("tooltip")).toHaveTextContent("Log in");
  });

  it("stays quiet while the rail is expanded", async () => {
    renderSidebar(true);
    await userEvent.hover(screen.getByRole("link", { name: "Assets" }));

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});

it.each(["rail", "drawer"])("replaces the %s placeholder with a working retry after an outage", async (layout) => {
  vi.useFakeTimers();
  try {
    fetchMock.mockImplementation(async () => Response.json({}, { status: 503 }));
    if (layout === "rail") renderSidebar(false);
    else renderDrawer();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10000);
    });

    const retry = screen.getByRole("button", { name: "Retry session" });
    fetchMock.mockResolvedValueOnce(Response.json({ user: null }));
    await act(async () => {
      fireEvent.click(retry);
    });
    expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
  } finally {
    vi.useRealTimers();
  }
});
