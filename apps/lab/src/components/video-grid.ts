// Repeat the three, four, three layout twice. Each set also fills complete rows on phones.
const SET_SIZE = 10;
export const VIDEO_GRID_CLASS = "grid grid-cols-2 gap-gallery sm:grid-cols-12 sm:gap-2";
export function isFeaturedVideo(index: number) {
  return (index % SET_SIZE) % 3 === 0;
}

export const VIDEO_GRID_CELLS = Array.from({ length: SET_SIZE * 2 }, (_, index) => {
  const phone = isFeaturedVideo(index) ? "col-span-2" : "col-span-1";
  const position = index % SET_SIZE;
  const wide = position >= 3 && position < 7 ? "sm:col-span-3" : "sm:aspect-[19/10] sm:col-span-4";
  return `aspect-video ${phone} ${wide}`;
});
