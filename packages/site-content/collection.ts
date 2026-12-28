import type { SeedAsset, SiteMediaSeed } from "./types";

const collection = [
  {
    id: "ghost-ridge",
    title: "Ghost Ridge",
    prompt:
      "Vertical 2:3 fine art wildlife photograph of a snow leopard looking into camera on a snowy mountain ledge, pale cyan eyes, soft airborne snow, deeply shaded blue spruce forest, warm backlit whiskers, telephoto.",
    category: "Nature",
    assetId: "cd70f394-a73f-4d8d-ab4a-4e7029697f90",
    width: 1024,
    height: 1536,
    aspectRatio: "2:3",
  },
  {
    id: "sunfall",
    title: "Sunfall",
    prompt:
      "Landscape 3:2 sci fi cinema still, a lone black suited astronaut standing on a reflective tidal flat before a colossal eclipsed ember orange sun, obsidian basalt cliffs, pale cyan horizon haze, low angle, dramatic silhouette.",
    category: "Space",
    assetId: "64d31e7d-4488-4b34-9361-aa6295a123a5",
    width: 1536,
    height: 1024,
    aspectRatio: "3:2",
  },
  {
    id: "rouge",
    title: "Rouge",
    prompt:
      "Square avant garde fashion photograph of an adult East Asian woman in a voluminous red sculpted silk hood, freckles, graphic silver eyeliner, windblown hair strands, cobalt sky, direct gaze, hard sunlight.",
    category: "Fashion",
    assetId: "40551f47-2293-4d1f-8cf4-ba74d9765bdb",
    width: 1254,
    height: 1254,
    aspectRatio: "1:1",
  },
  {
    id: "skyrail",
    title: "Skyrail",
    prompt:
      "Vertical 2:3 hand painted anime, tiny orange railcar on an impossibly tall arched viaduct over an emerald gorge, white cranes soaring in mist, sunlit cascading waterfalls, textured gouache and meticulous ink.",
    category: "City",
    assetId: "869f19da-7717-48eb-a0b0-730f30218406",
    width: 1024,
    height: 1536,
    aspectRatio: "2:3",
  },
  {
    id: "undertow",
    title: "Undertow",
    prompt:
      "Landscape 3:2 luxury sports photo, underwater view of a surfer on a lemon yellow board seen through a curling translucent turquoise wave from below, sun starburst, incredibly detailed bubbles, deep sapphire shadows.",
    category: "Nature",
    assetId: "5fbc2491-5933-4fc9-8aae-a42d50c15341",
    width: 1536,
    height: 1024,
    aspectRatio: "3:2",
  },
  {
    id: "forager",
    title: "Forager",
    prompt:
      "Square playful 3D studio sculpture of a tiny white ceramic exploration robot wearing oversized translucent orange goggles, perching on a mossy rock surrounded by mushrooms, dark teal bokeh, exquisitely crafted miniature.",
    category: "Abstract",
    assetId: "cb404272-1c1f-4425-a177-c5063ce1b97c",
    width: 1254,
    height: 1254,
    aspectRatio: "1:1",
  },
  {
    id: "ultramarine",
    title: "Ultramarine",
    prompt:
      "Vertical 2:3 surreal editorial, adult dancer floating high above sand dunes in a billowing ultramarine pleated dress that unfurls like a wave, full figure airborne, warm desert light, minimal cream sky, photographic.",
    category: "Fashion",
    assetId: "28574035-2c97-4aa1-b4e7-071f2f60edf7",
    width: 1024,
    height: 1536,
    aspectRatio: "2:3",
  },
  {
    id: "late-shift",
    title: "Late Shift",
    prompt:
      "Landscape 3:2 cinematic photograph, silver retro futuristic low slung coupe parked beside glowing magenta neon diner in the desert at blue hour, distant mountains, film halation, exceptional chrome details, no signage.",
    category: "Cinematic",
    assetId: "f770702e-d188-487d-a0bf-14cec0a10113",
    width: 1536,
    height: 1024,
    aspectRatio: "3:2",
  },
  {
    id: "citrus",
    title: "Citrus",
    prompt:
      "Square macro still life of a perfectly ripe blood orange cut in half splashing into sparkling water, bright crimson pulp, hard flash, pristine cyan backdrop, droplets suspended.",
    category: "Abstract",
    assetId: "00af0f4b-c79d-40f3-a7e0-198deab31561",
    width: 1254,
    height: 1254,
    aspectRatio: "1:1",
  },
  {
    id: "raven-guard",
    title: "Raven Guard",
    prompt:
      "Vertical 2:3 graphic fantasy oil painting of an enormous black raven with iridescent feathers perched atop the shoulder of a mysterious knight in engraved silver armor, vermilion sun disk, moody charcoal sky, expressive brush texture.",
    category: "Cinematic",
    assetId: "673741b4-a260-4ff7-b4ab-4850d0d711a4",
    width: 1024,
    height: 1536,
    aspectRatio: "2:3",
  },
] as const;

export const collectionAssets: SeedAsset[] = collection.map(({ id, assetId, width, height, aspectRatio }) => ({
  id: assetId,
  localPath: `images/collection/${id}.webp`,
  storageKey: `site/images/collection/${id}.webp`,
  kind: "image",
  contentType: "image/webp",
  width,
  height,
  aspectRatio,
  durationMs: null,
}));

export const collectionItems: SiteMediaSeed[] = collection.map(({ id, title, prompt, category, assetId }) => ({
  id,
  title,
  prompt,
  category,
  assetId,
  kind: "image",
  model: "OpenAI Image",
  cost: 0,
  createdAt: "Aquile collection",
}));
