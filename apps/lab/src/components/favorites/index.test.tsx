import "@/test/setup/media";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testMediaItems } from "@/test/fixtures/media";

const setFavoriteMock = vi.hoisted(() => vi.fn());
const loadFavoritePageMock = vi.hoisted(() => vi.fn());

vi.mock("@/components/favorites/actions", () => ({
  setFavorite: setFavoriteMock,
}));
vi.mock("@/lib/media/client", () => ({ loadFavoritePage: loadFavoritePageMock }));
vi.mock("@/components/auth/hooks", () => ({
  useSessionUser: () => ({ user: { id: "user-1", email: "test@example.com" }, loading: false }),
  useLoginHref: () => "/login",
}));

import { Favorites } from ".";
import { FavoriteButton } from "./favorite-button";
import { FavoritesSkeleton } from "./favorites-skeleton";

const OriginalObserver = globalThis.IntersectionObserver;

class InViewObserver {
  constructor(callback: IntersectionObserverCallback) {
    callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }

  observe() {}
  disconnect() {}
  unobserve() {}
  takeRecords() {
    return [];
  }
}

describe("favorites", () => {
  beforeEach(() => {
    setFavoriteMock.mockResolvedValue({ ok: true });
    loadFavoritePageMock.mockReset();
  });

  afterEach(() => {
    globalThis.IntersectionObserver = OriginalObserver;
  });

  it("sends an empty page to explore with the heart explained", () => {
    render(<Favorites items={[]} />);

    expect(screen.getByText("No favorites yet")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Tap the heart on a frame in Explore or Assets and it will wait here so you can recreate it later.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse Explore" })).toHaveAttribute("href", "/explore");
  });

  it("renders saved frames when there are favorites", () => {
    const { container } = render(<Favorites items={testMediaItems.slice(0, 3)} />);

    expect(screen.getAllByRole("article")).toHaveLength(3);
    expect(screen.queryByText("No favorites yet")).not.toBeInTheDocument();
    expect(container.querySelectorAll("[data-media-skeleton]")).toHaveLength(3);
  });

  it("removes an unfavorited card without a refetch", async () => {
    render(<Favorites items={testMediaItems.slice(0, 2)} />);

    for (const image of screen.getAllByRole("img")) fireEvent.load(image);

    await userEvent.click(screen.getAllByRole("button", { name: "Remove from favorites" })[0]!);

    expect(screen.getAllByRole("article")).toHaveLength(1);
  });

  it("shows a fresh like before the server list catches up", async () => {
    const liked = testMediaItems[2]!;

    const heart = render(
      <FavoriteButton assetId={liked.assetId ?? liked.id} item={liked} favorite={false} onChange={() => {}} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Add to favorites" }));
    heart.unmount();

    render(<Favorites items={[]} />);

    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.queryByText("No favorites yet")).not.toBeInTheDocument();
  });

  it("appends older favorites when the grid reaches the end", async () => {
    const older = testMediaItems.slice(3, 4);
    const result = { ok: true, items: older, nextCursor: null };
    const page = Promise.withResolvers<typeof result>();
    loadFavoritePageMock.mockReturnValueOnce(page.promise);
    globalThis.IntersectionObserver = InViewObserver as never;

    const { container } = render(<Favorites items={testMediaItems.slice(0, 2)} initialCursor="cursor-1" />);

    await waitFor(() => expect(container.querySelector("[data-page-tile]")).not.toBeNull());
    expect(screen.queryByText(/Loading more/)).toBeNull();
    page.resolve(result);
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(3));
    expect(loadFavoritePageMock).toHaveBeenCalledWith("cursor-1");
    expect(container.querySelector("[data-page-tile]")).toBeNull();
  });

  it("keeps the original card through overlapping pages and stops cyclic cursors", async () => {
    const first = testMediaItems[0]!;
    loadFavoritePageMock
      .mockResolvedValueOnce({ ok: true, items: [{ ...first, id: "placement", assetId: first.id }], nextCursor: "b" })
      .mockResolvedValueOnce({ ok: true, items: [testMediaItems[1]], nextCursor: "a" });
    globalThis.IntersectionObserver = InViewObserver as never;
    render(<Favorites items={[first]} initialCursor="a" />);
    const original = screen.getByRole("article");
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(2));
    expect(screen.getAllByRole("article")[0]).toBe(original);
    expect(loadFavoritePageMock.mock.calls).toEqual([["a"], ["b"]]);
  });

  it("offers a retry instead of a skeleton or an empty state after network failures", async () => {
    loadFavoritePageMock
      .mockRejectedValueOnce(new Error("Offline"))
      .mockRejectedValueOnce(new Error("Still offline"))
      .mockResolvedValueOnce({ ok: true, items: testMediaItems.slice(0, 1), nextCursor: null });
    globalThis.IntersectionObserver = InViewObserver as never;

    const { container } = render(<Favorites items={[]} initialCursor="cursor-1" />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load more items.");
    expect(container.querySelector("[data-media-grid-skeleton]")).toBeNull();
    expect(screen.queryByText("No favorites yet")).not.toBeInTheDocument();
    expect(loadFavoritePageMock).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(loadFavoritePageMock).toHaveBeenCalledTimes(2);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("article")).toBeInTheDocument();
    expect(loadFavoritePageMock.mock.calls).toEqual([["cursor-1"], ["cursor-1"], ["cursor-1"]]);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("renders the shared media skeleton while loading", () => {
    const { container } = render(<FavoritesSkeleton />);
    const grid = container.querySelector("[data-media-grid-skeleton]");

    expect(screen.getByRole("heading", { level: 1, name: "Favorites" })).toBeInTheDocument();
    expect(grid).not.toBeNull();
    expect(grid).toHaveAttribute("aria-hidden", "true");
    expect(grid!.children).toHaveLength(12);
  });
});
