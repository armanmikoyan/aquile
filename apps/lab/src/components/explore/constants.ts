import type { MediaSearchField } from "@/lib/media/types";

export const EXPLORE_COPY = {
  title: "Explore",
  description:
    "Work made with every Aquile model. Inspect the prompt, model and price, then remix it in your own studio.",
  action: "Open studio",
};

export const EXPLORE_SEARCH_FIELDS: MediaSearchField[] = ["title", "prompt", "model"];

/** Frames on one board page: exactly one per mosaic slot. */
export const EXPLORE_PAGE_SIZE = 14;

/**
 * A fixed 12 x 12 mosaic. Every page reuses the same slot map, so a page
 * fetched while scrolling looks exactly like the one above it.
 */
export const EXPLORE_BOARD_CLASS = "explore-board grid w-full grid-cols-12 gap-3";

/**
 * Column and row spans for the 14 frames of one page, top to bottom. The row
 * ends let a short page shrink to its last used line instead of reserving
 * empty rows above the footer.
 */
export const EXPLORE_BOARD_SLOTS = [
  "col-span-3 row-span-4",
  "col-span-3 row-span-3 col-start-4",
  "col-span-3 row-span-3 col-start-7",
  "col-span-3 row-span-4 col-start-10",
  "col-span-3 row-span-5 col-start-4 row-start-4",
  "col-span-3 row-span-5 col-start-7 row-start-4",
  "col-span-3 row-span-3 col-start-10 row-start-5",
  "col-span-3 row-span-3 col-start-1 row-start-5",
  "col-span-3 row-span-3 col-start-1 row-start-8",
  "col-span-3 row-span-3 col-start-10 row-start-8",
  "col-span-3 row-span-2 col-start-4 row-start-9",
  "col-span-3 row-span-2 col-start-7 row-start-9",
  "col-span-6 row-span-2 col-start-7 row-start-11",
  "col-span-6 row-span-2 col-start-1 row-start-11",
] as const;

/** The last row each slot touches, so a page can be cut at its true bottom. */
export const EXPLORE_BOARD_ROW_ENDS = [4, 3, 3, 4, 8, 8, 7, 7, 10, 10, 10, 10, 12, 12] as const;

export const EXPLORE_RESULTS_COPY = {
  frame: "frame",
  frames: "frames",
  emptyTitle: "No frames found",
  emptyDescription: "Try another search or switch between Video and Image.",
  clearFilters: "Reset filters",
};

export const EXPLORE_TOOLBAR_COPY = {
  searchPlaceholder: "Search",
  searchLabel: "Search explore",
  filterLabel: "Filter by type",
};
