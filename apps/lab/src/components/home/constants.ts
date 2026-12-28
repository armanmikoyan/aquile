import { FEATURED_MODEL_SLUGS } from "@/lib/catalog/constants";

import { collectionAssets, featuredImages } from "@aquile/site-content";
export const IMAGE_GRID_CELLS = collectionAssets
  .slice(0, featuredImages.length)
  .map((asset) => asset.aspectRatio.replace(":", " / "));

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
    titleAfter: " Studio",
    description: "Describe a scene and explore different styles, lighting, and compositions.",
    action: "Open gallery",
  },
  videos: {
    titleBefore: "",
    titleAccent: "Video",
    titleAfter: " Studio",
    description: "Start with a prompt or an image and direct how the scene moves.",
    action: "Explore more",
  },
  promo: {
    title: "Limited time offer: 30% off all models",
    action: "Claim 30% off all models",
    bannerSrc: "/brand/discount-glass.avif",
    bannerWidth: 1672,
    bannerHeight: 941,
  },
};

/** Hero models shown in the home promo card, in priority order. */
export const TOP_MODEL_SLUGS = FEATURED_MODEL_SLUGS.slice(0, 6);
