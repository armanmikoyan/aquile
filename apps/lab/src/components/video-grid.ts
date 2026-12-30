// Three wide shots, a strip of four, then three more. Phones use five pairs.
export const VIDEO_GRID_CLASS = "grid grid-cols-2 gap-gallery sm:grid-cols-12 sm:gap-2";
export const VIDEO_GRID_CELLS = Array.from({ length: 10 }, (_, index) =>
  index >= 3 && index < 7 ? "aspect-video sm:col-span-3" : "aspect-video sm:aspect-[19/10] sm:col-span-4",
);
