import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EXPLORE_BOARD_SLOTS, EXPLORE_COPY } from "./constants";
import { ExploreSkeleton } from "./explore-skeleton";

describe("explore skeleton", () => {
  it("shows the live header over one hidden board with a tile per mosaic slot", () => {
    const { container } = render(<ExploreSkeleton />);
    const board = container.querySelector<HTMLElement>(".grid.grid-cols-12")!;
    const tiles = [...board.children];

    expect(screen.getByRole("heading", { level: 1, name: EXPLORE_COPY.title })).toBeInTheDocument();
    const studio = screen.getByRole("link", { name: "Open studio" });
    expect(studio).toHaveAttribute("data-variant", "secondary");
    expect(studio.querySelector("svg")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Video" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Image" })).toBeInTheDocument();
    expect(board.closest("[aria-hidden='true']")).not.toBeNull();
    expect(tiles).toHaveLength(EXPLORE_BOARD_SLOTS.length);
    expect(board.style.aspectRatio).toBe("12 / 12");
    expect(
      tiles.every((tile) => tile.classList.contains("rounded-sm") && tile.classList.contains("lg:rounded-xl")),
    ).toBe(true);
  });
});
