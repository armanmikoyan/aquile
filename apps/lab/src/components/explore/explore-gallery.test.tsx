import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";
import { EXPLORE_PAGE_SIZE } from "./constants";
import { ExploreGallery } from "./explore-gallery";

let onIntersect: IntersectionObserverCallback | null = null;
const OriginalObserver = globalThis.IntersectionObserver;

class FakeObserver {
  constructor(callback: IntersectionObserverCallback) {
    onIntersect = callback;
  }
  observe() {}
  disconnect() {}
}

/** A sentinel that is always in view: it reports itself on every observe, like a short page that never fills the screen. */
class InViewObserver {
  private callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
  }
  observe() {
    queueMicrotask(() => {
      this.callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    });
  }
  disconnect() {}
}

afterEach(() => {
  onIntersect = null;
  globalThis.IntersectionObserver = OriginalObserver;
});

const catalogue = Array.from({ length: 4 }, (_, copy) =>
  testMediaItems.map((item) => ({ ...item, id: `${copy}-${item.id}` })),
).flat();

const frames = () => screen.getAllByRole("article");
const counter = () => screen.getByText(/\d+ frames?/);

describe("explore gallery", () => {
  it("renders one board page with the video count", () => {
    render(<ExploreGallery items={catalogue} />);

    expect(frames()).toHaveLength(EXPLORE_PAGE_SIZE);
    expect(counter()).toHaveTextContent(`${catalogue.filter((item) => item.kind === "video").length} frames`);
  });

  it("filters by kind", async () => {
    render(<ExploreGallery items={catalogue} />);
    expect(screen.getAllByRole("tab")).toHaveLength(2);
    expect(screen.getByRole("tab", { name: /^Video/ })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("tab", { name: /^Image/ }));

    expect(counter()).toHaveTextContent(/\(image\)/);
    expect(frames()).toHaveLength(EXPLORE_PAGE_SIZE);
  });

  it("keeps the search when switching kinds and resets to video", async () => {
    render(<ExploreGallery items={catalogue} />);
    const search = screen.getByPlaceholderText("Search");
    await userEvent.type(search, "Aquile Image");
    await userEvent.click(screen.getByRole("tab", { name: /^Image/ }));
    expect(search).toHaveValue("Aquile Image");
    expect(frames()).toHaveLength(EXPLORE_PAGE_SIZE);
    await userEvent.type(search, "missing");
    await userEvent.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(search).toHaveValue("");
    expect(screen.getByRole("tab", { name: /^Video/ })).toHaveAttribute("aria-selected", "true");
  });

  it("searches titles, prompts and models", async () => {
    render(<ExploreGallery items={catalogue} />);
    await userEvent.type(screen.getByPlaceholderText("Search"), "Aquile Motion");

    expect(frames().length).toBeGreaterThan(0);
    expect(frames().length).toBeLessThanOrEqual(EXPLORE_PAGE_SIZE);
  });

  it("shows an empty state when the filters exclude everything", async () => {
    render(<ExploreGallery items={catalogue} />);
    await userEvent.type(screen.getByPlaceholderText("Search"), "nothing-matches-this");

    expect(screen.queryAllByRole("article")).toHaveLength(0);
    expect(screen.getByText("No frames found")).toBeInTheDocument();
  });

  it("places every frame in a slot of the 12-column board", () => {
    render(<ExploreGallery items={catalogue} />);
    const tile = frames()[0].parentElement!;
    const slot = tile.parentElement!;
    const board = slot.parentElement!;

    expect(board).toHaveClass("grid", "grid-cols-12", "gap-3");
    expect(board.style.aspectRatio).toBe("12 / 12");
    expect(board.style.gridTemplateRows).toBe("repeat(12, minmax(0, 1fr))");
    expect(slot).toHaveClass("col-span-3");
    // A card gliding to its new slot after a filter change must not be clipped by it.
    expect(slot).not.toHaveClass("overflow-hidden");
    expect(frames()[0]).toHaveClass("rounded-xl");
  });

  it("appends a whole page without moving the frames already shown", () => {
    globalThis.IntersectionObserver = FakeObserver as never;
    render(<ExploreGallery items={catalogue} />);
    const before = frames().map((frame) => frame.textContent);

    act(() => {
      onIntersect?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });

    const after = frames();

    expect(after).toHaveLength(EXPLORE_PAGE_SIZE * 2);
    expect(after.slice(0, before.length).map((frame) => frame.textContent)).toEqual(before);
  });

  it("keeps paging while the sentinel stays in view", async () => {
    globalThis.IntersectionObserver = InViewObserver as never;
    render(<ExploreGallery items={catalogue} />);

    await waitFor(() => expect(frames()).toHaveLength(catalogue.filter((item) => item.kind === "video").length), {
      timeout: 3000,
    });
  });
});
