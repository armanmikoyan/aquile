// @vitest-environment node
import { describe, expect, it } from "vitest";
import { chunkPages } from "./utils";

describe("board pages", () => {
  it("splits frames into full pages with a short last page", () => {
    const pages = chunkPages(
      Array.from({ length: 30 }, (_, index) => index),
      14,
    );

    expect(pages.map((page) => page.length)).toEqual([14, 14, 2]);
    expect(pages[0][0]).toBe(0);
    expect(pages[2]).toEqual([28, 29]);
  });

  it("returns no pages for an empty list or a broken size", () => {
    expect(chunkPages([], 14)).toEqual([]);
    expect(chunkPages([1, 2], 0)).toEqual([]);
  });
});
