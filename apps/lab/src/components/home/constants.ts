import { FEATURED_MODEL_SLUGS } from "@/lib/catalog/constants";

import { featuredAspects } from "@aquile/site-content";
export const IMAGE_GRID_CELLS = featuredAspects;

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
