import { VIDEO_GRID_CELLS } from "../video-grid";

export const EXPLORE_COPY = {
  title: "Explore",
  description:
    "Work made with every Aquile model. Inspect the prompt, model and price, then remix it in your own studio.",
};

/** Frames on one board page: exactly one per mosaic slot. */
export const EXPLORE_PAGE_SIZE = 14;

// The two portrait clips below the featured videos span both rows of the wide pair.
export const FEATURED_VIDEO_SLOTS = [
  ...VIDEO_GRID_CELLS,
  "aspect-[9/16] sm:aspect-auto sm:col-span-3 sm:row-span-2",
  "aspect-[9/16] sm:aspect-auto sm:col-span-3 sm:row-span-2",
  "aspect-video sm:col-span-6",
  "aspect-video sm:col-span-6",
];

/** The mixed-format mosaic for older videos. */
export const EXPLORE_BOARD_CLASS = "explore-board grid w-full grid-cols-12 gap-3";

/** Column and row spans for a complete page, top to bottom. */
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

export const EXPLORE_RESULTS_COPY = {
  emptyTitle: "No frames found",
};

export const EXPLORE_TOOLBAR_COPY = {
  filterLabel: "Filter by type",
};
