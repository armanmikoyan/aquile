// Three wide shots, a strip of four, then three more. On phones, alternate full-width videos and pairs.
export const VIDEO_GRID_CLASS = "grid grid-cols-2 gap-gallery sm:grid-cols-12 sm:gap-2";
export function isFeaturedVideo(index: number) {
  return index % 3 === 0;
}

export const VIDEO_GRID_CELLS = Array.from({ length: 10 }, (_, index) => {
  const phone = isFeaturedVideo(index) ? "col-span-2" : "col-span-1";
  const wide = index >= 3 && index < 7 ? "sm:col-span-3" : "sm:aspect-[19/10] sm:col-span-4";
  return `aspect-video ${phone} ${wide}`;
});
