import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EXPLORE_PAGE_SIZE, EXPLORE_COPY } from "./constants";
import { ExploreSkeleton } from "./explore-skeleton";

describe("explore skeleton", () => {
  it("shows the live header over one page of single-column video placeholders", () => {
    const { container } = render(<ExploreSkeleton />);
    const tiles = [...container.querySelectorAll(".skeleton-pulse")];

    expect(screen.getByRole("heading", { level: 1, name: EXPLORE_COPY.title })).toBeInTheDocument();
    const studio = screen.getByRole("link", { name: "Open studio" });
    expect(studio).toHaveAttribute("data-variant", "secondary");
    expect(studio.querySelector("svg")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Video" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Image" })).toBeInTheDocument();
    expect(tiles[0].parentElement!.closest("[aria-hidden='true']")).not.toBeNull();
    expect(tiles).toHaveLength(EXPLORE_PAGE_SIZE);
    expect(tiles.every((tile) => tile.parentElement!.classList.contains("w-(--tile)"))).toBe(true);
    expect(
      tiles.every((tile) => tile.classList.contains("rounded-sm") && tile.classList.contains("lg:rounded-xl")),
    ).toBe(true);
  });
});
