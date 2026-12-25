import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MediaGridSkeleton } from ".";

describe("media grid skeleton", () => {
  it("renders the same uniform, hidden grid on every media list", () => {
    const { container } = render(<MediaGridSkeleton className="mt-3" />);
    const grid = container.firstElementChild!;
    const tiles = [...grid.children];

    expect(grid).toHaveAttribute("aria-hidden", "true");
    expect(grid).toHaveClass("grid", "grid-cols-2", "gap-3", "lg:grid-cols-3", "xl:grid-cols-4", "mt-3");
    expect(tiles).toHaveLength(12);
    expect(tiles.every((tile) => tile.classList.contains("aspect-3/4"))).toBe(true);
  });
});
