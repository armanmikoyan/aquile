import { FEATURED_MODEL_SLUGS } from "@/lib/catalog/constants";

/**
 * Six-cell image mosaic: a centre anchor split into two stacked tiles, with
 * two portrait rails either side. Every rail tile is 3 × 5 and each centre
 * tile is 6 × 5 on the 16:9 canvas, so the layout has no video frames.
 */
export const IMAGE_GRID_CELLS = [
  "lg:col-start-1 lg:row-start-1 lg:col-span-3 lg:row-span-5",
  "lg:col-start-1 lg:row-start-6 lg:col-span-3 lg:row-span-5",
  "lg:col-start-10 lg:row-start-1 lg:col-span-3 lg:row-span-5",
  "lg:col-start-10 lg:row-start-6 lg:col-span-3 lg:row-span-5",
  "lg:col-start-4 lg:row-start-1 lg:col-span-6 lg:row-span-5",
  "lg:col-start-4 lg:row-start-6 lg:col-span-6 lg:row-span-5",
];

/**
 * Nine-cell video mosaic, mirror-symmetric about the centre column. The
 * library is almost entirely 9:16, so every slot is portrait except one wide
 * centre (2.14:1) that gives the landscape clips a home: a five-up band with a
 * 2-2-4-2-2 rhythm, then a four-up portrait base.
 */
export const VIDEO_GRID_CELLS = [
  "lg:col-start-1 lg:row-start-1 lg:col-span-2 lg:row-span-5",
  "lg:col-start-3 lg:row-start-1 lg:col-span-2 lg:row-span-5",
  "lg:col-start-5 lg:row-start-1 lg:col-span-4 lg:row-span-5",
  "lg:col-start-9 lg:row-start-1 lg:col-span-2 lg:row-span-5",
  "lg:col-start-11 lg:row-start-1 lg:col-span-2 lg:row-span-5",
  "lg:col-start-1 lg:row-start-6 lg:col-span-3 lg:row-span-7",
  "lg:col-start-4 lg:row-start-6 lg:col-span-3 lg:row-span-7",
  "lg:col-start-7 lg:row-start-6 lg:col-span-3 lg:row-span-7",
  "lg:col-start-10 lg:row-start-6 lg:col-span-3 lg:row-span-7",
];

export const HOME_COPY = {
  images: {
    titleBefore: "",
    titleAccent: "Image",
    titleAfter: " generation",
    description: "Generate images from a prompt and keep every result in your library.",
    action: "Open gallery",
  },
  videos: {
    titleBefore: "",
    titleAccent: "Video",
    titleAfter: " generation",
    description: "Turn a prompt into motion across every ratio, without rebuilding the shot.",
    action: "Explore more",
  },
  promo: {
    title: "Limited time offer: 30% off all models",
    action: "Claim 30% off all models",
    bannerSrc: "/brand/discount-banner.avif",
    bannerWidth: 1344,
    bannerHeight: 756,
  },
};

/** Hero models shown in the home promo card, in priority order. */
export const TOP_MODEL_SLUGS = FEATURED_MODEL_SLUGS.slice(0, 6);
