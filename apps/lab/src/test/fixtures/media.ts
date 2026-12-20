import type { MediaItem } from "@/lib/media/types";
const ASPECTS = ["16 / 9", "9 / 16", "21 / 9", "4 / 3", "3 / 4", "1 / 1"] as const;

export const testMediaItems: MediaItem[] = Array.from({ length: 14 }, (_, index) => {
  const isVideo = index % 2 === 0;
  const id = String(index + 1).padStart(2, "0");

  return {
    id,
    title: isVideo ? `Motion Clip ${id}` : `Image Frame ${id}`,
    prompt: `Directed scene ${id} in soft studio light`,
    kind: isVideo ? "video" : "image",
    category: isVideo ? "Fashion" : "Abstract",
    src: isVideo ? `https://r2.test/videos/${id}/preview.mp4` : `https://r2.test/images/${id}.png`,
    wallSrc: isVideo ? `https://r2.test/videos/${id}/preview-wall.mp4` : undefined,
    poster: isVideo ? `https://r2.test/videos/${id}/poster.jpg` : `https://r2.test/images/${id}.png`,
    aspect: ASPECTS[index % ASPECTS.length],
    model: isVideo ? "Aquile Motion 2" : "Aquile Image 2",
    cost: isVideo ? 0.51 : 0.07,
    duration: isVideo ? "0:15" : undefined,
    createdAt: "12 min ago",
  };
});

export const testWallColumns: MediaItem[][] = Array.from({ length: 5 }, (_, col) => [
  testMediaItems[(col * 2) % 6],
  testMediaItems[(col * 2 + 2) % 6],
  testMediaItems[(col * 2 + 4) % 6],
]);
