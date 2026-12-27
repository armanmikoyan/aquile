import type { SeedAsset, SiteMediaSeed } from "./types";

const collection = [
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
  {
    id: "ice-orchid",
    title: "Ice Orchid",
    prompt:
      "Square luxury studio macro of a single translucent ice blue glass orchid encased in clear melting ice, caustic highlights on midnight blue, exquisite refraction.",
    category: "Abstract",
    assetId: "43ade39a-26cc-4402-9c05-1cecccad1d7b",
    width: 1254,
    height: 1254,
    aspectRatio: "1:1",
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
