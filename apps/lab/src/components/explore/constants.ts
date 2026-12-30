export const EXPLORE_COPY = {
  title: "Explore",
  description:
    "Work made with every Aquile model. Inspect the prompt, model and price, then remix it in your own studio.",
};

export const EXPLORE_PAGE_SIZE = 14;

export const EXPLORE_RESULTS_COPY = {
  emptyTitle: "No frames found",
};

export const EXPLORE_TOOLBAR_COPY = {
  filterLabel: "Filter by type",
};

// Only the grid crops previews. The viewer always uses the source aspect.
export function exploreAspect(aspect: string) {
  if (aspect === "9 / 16") return "3 / 4";
  if (aspect === "21 / 9") return "3 / 2";
  if (aspect === "16 / 9") return "7 / 5";
  return aspect;
}
