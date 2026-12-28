import type { SiteEntries } from "../types";
import { SHOWCASE_ITEMS } from "../showcase";

export const nav = {
  megaMenus: [
    {
      key: "image",
      label: "Image",
      title: "Images with a point of view",
      description: "Art-direct a frame with references, precise ratios and production-ready detail.",
      href: "/create/image",
      cta: "Open image studio",
      features: [],
      models: [],
      previews: [
        SHOWCASE_ITEMS.astronautRingedPlanet,
        SHOWCASE_ITEMS.tigerCityRun,
        SHOWCASE_ITEMS.neonBloom,
        SHOWCASE_ITEMS.gourmetBurger,
      ],
    },
    {
      key: "video",
      label: "Video",
      title: "Shots that hold up in the edit",
      description: "Generate cinematic motion from an image or a prompt, then keep the good takes.",
      href: "/create/video",
      cta: "Open video studio",
      features: [],
      models: [],
      previews: [
        SHOWCASE_ITEMS.ashfield,
        SHOWCASE_ITEMS.bridgeClash,
        SHOWCASE_ITEMS.coldDrop,
        SHOWCASE_ITEMS.sunsetRider,
      ],
    },
    {
      key: "audio",
      label: "Audio",
      title: "Sound that carries the cut",
      description: "Generate voice, score and effects, then mix them into the scene.",
      href: "/create/audio",
      cta: "Open audio studio",
      features: [],
      models: [],
      previews: [
        SHOWCASE_ITEMS.tigerCityRun,
        SHOWCASE_ITEMS.astronautOrbit,
        SHOWCASE_ITEMS.alpineSunrise,
        SHOWCASE_ITEMS.orangeRoom,
      ],
    },
  ],
} satisfies NonNullable<SiteEntries["nav"]>;
