import { glacial } from "./glacial";
import { otherworlds } from "./otherworlds";
import { neonLegends } from "./neon-legends";
import { epicScenes } from "./epic-scenes";
import { worldMotion } from "./world-motion";
import { streetMotion } from "./street-motion";
import { gallery } from "./gallery";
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

const previousCollection = [
  {
    id: "cobalt",
    title: "Cobalt",
    prompt:
      "Vertical 2:3 fashion editorial portrait of an adult Black woman with sculptural silver ear jewelry, wet short hair and cobalt pleated couture collar against luminous tangerine, cyan rim light, tactile film grain.",
    category: "Fashion",
    assetId: "d17e2d70-dd34-4987-9727-542f0e737384",
    width: 1024,
    height: 1536,
    aspectRatio: "2:3",
  },
  {
    id: "black-shore",
    title: "Black Shore",
    prompt:
      "Wide 16:9 cinematic science fiction still of a colossal ivory research vessel hovering above Icelandic black sand, tiny orange expedition team, glacial cyan fog, low angle.",
    category: "Space",
    assetId: "50a23bf8-77c9-4c48-bd4d-665a4d718a45",
    width: 1672,
    height: 941,
    aspectRatio: "16:9",
  },
  {
    id: "kingfisher",
    title: "Kingfisher",
    prompt:
      "Square wildlife photograph of a diving kingfisher beneath the waterline, sapphire feathers in sunlight, suspended silver bubbles and deep emerald water.",
    category: "Nature",
    assetId: "f851167c-566d-4140-b000-5f5fba77fa2d",
    width: 1254,
    height: 1254,
    aspectRatio: "1:1",
  },
  {
    id: "alpine-circuit",
    title: "Alpine Circuit",
    prompt:
      "Landscape 3:2 motorsport panning photo of a vintage unbranded vermilion endurance racing car speeding through a wet alpine hairpin, dramatic spray, misty teal pines.",
    category: "Cinematic",
    assetId: "13d0ffc1-f24f-4d6c-a404-880e8640181d",
    width: 1536,
    height: 1024,
    aspectRatio: "3:2",
  },
  {
    id: "midnight-drift",
    title: "Midnight Drift",
    prompt:
      "Vertical 9:16 surreal fine art photo of a giant luminous moon jellyfish floating between nocturnal apartment towers with warm windows, tiny pedestrian holding yellow umbrella on rain slick street.",
    category: "Abstract",
    assetId: "57f79eb6-9350-4818-a50e-5c3f0f355f74",
    width: 941,
    height: 1672,
    aspectRatio: "9:16",
  },
  {
    id: "lantern-trail",
    title: "Lantern Trail",
    prompt:
      "Vertical 2:3 handcrafted miniature stop motion world, whimsical woolly ivory mountain creature with tiny dark eyes, saffron scarf, carrying a lantern through blue snowy pines, warm bokeh and tangible felt fibers.",
    category: "Nature",
    assetId: "bd12c22e-8618-4921-ba7c-017b3553d0ae",
    width: 1024,
    height: 1536,
    aspectRatio: "2:3",
  },
  {
    id: "sandstone",
    title: "Sandstone",
    prompt:
      "Landscape 3:2 architectural photograph of a cantilevered brutalist desert residence carved into rust sandstone, luminous turquoise infinity pool, long afternoon shadows.",
    category: "City",
    assetId: "3a43a492-5109-409f-8712-920a63d896ad",
    width: 1536,
    height: 1024,
    aspectRatio: "3:2",
  },
  {
    id: "harbor-courier",
    title: "Harbor Courier",
    prompt:
      "Vertical 2:3 original hand painted anime, an adult courier with scarlet jacket and white helmet sitting on a rooftop ledge looking over a turquoise harbor city at golden hour, billowing clouds, intricate linework.",
    category: "City",
    assetId: "41652d8a-5cb2-4b65-a2dc-a64c8411b24e",
    width: 1024,
    height: 1536,
    aspectRatio: "2:3",
  },
  {
    id: "breaking-light",
    title: "Breaking Light",
    prompt:
      "Wide 16:9 contemporary oil painting of three white horses galloping through breaking turquoise waves at sunrise, loose impasto strokes, peach light, deep indigo shadows.",
    category: "Nature",
    assetId: "6d5a464d-7f8b-442b-9de1-ee871358936d",
    width: 1672,
    height: 941,
    aspectRatio: "16:9",
  },
] as const;

const allImages = [
  ...glacial,
  ...otherworlds,
  ...neonLegends,
  ...epicScenes,
  ...worldMotion,
  ...streetMotion,
  ...gallery,
  ...collection,
  ...previousCollection,
];

export const collectionAssets: SeedAsset[] = allImages.map((image) => {
  const { id, assetId, width, height, aspectRatio } = image;
  const fileName = "fileName" in image ? image.fileName : `${id}.webp`;
  return {
    id: assetId,
    localPath: `images/collection/${fileName}`,
    storageKey: `site/images/collection/${fileName}`,
    kind: "image",
    contentType: "image/webp",
    width,
    height,
    aspectRatio,
    durationMs: null,
  };
});

export const collectionItems: SiteMediaSeed[] = allImages.map(({ id, title, prompt, category, assetId }) => ({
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

// Pair similar proportions so both cards stay readable on phones.
const featuredIds = [
  "raven-guard",
  "ghost-ridge",
  "blacktop-nova",
  "crimson-transit",
  "ember-falcon",
  "ashen-court",
  "ghost-wing",
  "tunnel-pursuit",
  "suit-sprint",
  "low-orbit",
  "ion-sentinel",
  "skyrail",
  "midair-exchange",
  "ash-cathedral",
  "wolf-oath",
  "downhill-rush",
  "aragats-passage",
  "photon-hound",
  "sweet-orbit",
  "eclipse-diver",
] as const;

export const featuredImages = featuredIds.map((id) => collectionItems.find((image) => image.id === id)!);
export const featuredAspects = featuredIds.map((id) =>
  allImages.find((image) => image.id === id)!.aspectRatio.replace(":", " / "),
);
