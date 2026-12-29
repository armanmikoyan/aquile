import type { SeedAsset, SiteMediaSeed } from "./types";

// Public model demos from fal.ai. These prompts describe the shots for Recreate.
const drops = [
  {
    id: "neon-pursuit",
    title: "Neon Pursuit",
    model: "Seedance 2.0",
    category: "City",
    prompt:
      "Cut from a driver’s eyes in the rearview mirror to a low tracking shot along the wheel as neon signs streak across wet asphalt at night.",
    assetId: "0007bc8b-f0d7-52b7-9755-0c10b5821ca3",
    wallAssetId: "c4ea2344-0ce9-5ef4-95b2-c217c6ad2896",
    posterAssetId: "d862617c-08f3-58fe-9390-ebc96d1c002a",
    width: 3840,
    height: 2160,
    posterHeight: 450,
    durationMs: 7542,
  },
  {
    id: "studio-portrait",
    title: "Studio Portrait",
    model: "Kling 3.0",
    category: "Fashion",
    prompt:
      "A model wearing long crystal earrings turns toward the lens. Hold a tight portrait as cool blue and soft pink light move across her face.",
    assetId: "c67f7725-1e8b-577d-821a-4f71a602d421",
    wallAssetId: "b67a81ee-8019-58f1-9806-0c26bc3633d9",
    posterAssetId: "62d040f0-9160-5f34-9a5d-b1790a9f4947",
    width: 3840,
    height: 2160,
    posterHeight: 450,
    durationMs: 5042,
  },
  {
    id: "lunar-landing",
    title: "Lunar Landing",
    model: "Seedance 2.0",
    category: "Space",
    prompt:
      "Start on the Earth reflected in an astronaut’s visor. Cut to a boot kicking up moon dust in slow motion, then a gloved hand brushing the surface.",
    assetId: "db9022fa-2393-5858-84ac-d1b4a3012942",
    wallAssetId: "fb3448c1-b6fb-5ff7-a37a-0a877a1287bb",
    posterAssetId: "4a088cbe-6089-56a5-bec9-682c209a23f2",
    width: 3840,
    height: 2160,
    posterHeight: 450,
    durationMs: 10042,
  },
  {
    id: "canyon-house",
    title: "Canyon House",
    model: "Kling O3",
    category: "Cinematic",
    prompt:
      "Orbit a glass house on the edge of a desert canyon at golden hour. Pull back slowly to reveal the reflecting pool and the valley below.",
    assetId: "0cfe955b-8985-5ab3-8c49-2f3575a42797",
    wallAssetId: "94063c09-696c-51b3-98dc-306d1f2ab06f",
    posterAssetId: "701332bf-af1d-5a0f-8845-1283c109f8d2",
    width: 3840,
    height: 2160,
    posterHeight: 450,
    durationMs: 5042,
  },
  {
    id: "forest-encounter",
    title: "Forest Encounter",
    model: "Kling 3.0",
    category: "Cinematic",
    prompt:
      "On a torchlit path in a misty forest, follow a warrior turning to face a winged creature as it swoops between the trees.",
    assetId: "32d5c862-26ef-5d69-9a75-8fa05431a7ef",
    wallAssetId: "e369b15e-aebd-5647-8fe8-99b928147fe2",
    posterAssetId: "90343cfc-fdb3-57c7-8040-edfaedfb5d54",
    width: 3852,
    height: 2152,
    posterHeight: 446,
    durationMs: 5042,
  },
  {
    id: "kitchen-fire",
    title: "Kitchen Fire",
    model: "Seedance 2.0",
    category: "Cinematic",
    prompt:
      "Follow a chef slicing a red pepper, then cut to a low angle as the pan tilts and a sheet of flame rolls up through the kitchen.",
    assetId: "e65ce5ce-f7ea-522d-b8cf-5904f972a288",
    wallAssetId: "58c62fed-c817-559b-b7a0-5d9423271afb",
    posterAssetId: "650ec093-ff99-5b11-884b-22924b6ee660",
    width: 3840,
    height: 2160,
    posterHeight: 450,
    durationMs: 5583,
  },
  {
    id: "desert-light",
    title: "Desert Light",
    model: "Seedance 2.0",
    category: "Portrait",
    prompt:
      "Extreme close-up of a desert traveler at sunset. Track from his beard to his eye as the low sun catches individual strands of hair.",
    assetId: "fb56d761-ccca-5dd7-8aec-b62258e1eea9",
    wallAssetId: "d3ec89d3-5d92-5d0b-8d1c-3824b0833ad2",
    posterAssetId: "fd188097-99c3-5a11-bdac-e695e9303be1",
    width: 3840,
    height: 2160,
    posterHeight: 450,
    durationMs: 10042,
  },
  {
    id: "arctic-simulation",
    title: "Arctic Simulation",
    model: "Seedance 2.0",
    category: "Cinematic",
    prompt:
      "A polar bear approaches an explorer on the ice. Cut back to a living room as a woman lifts her VR headset.",
    assetId: "2f9ecaf4-11d5-5baf-aa3d-f929cc6bafd8",
    wallAssetId: "c7f9b3b4-8a8a-51de-8cfa-d1e65803c51b",
    posterAssetId: "14496de9-b754-5afc-ba74-9e86972b4b03",
    width: 3840,
    height: 2160,
    posterHeight: 450,
    durationMs: 10042,
  },
  {
    id: "copper-kettle",
    title: "Copper Kettle",
    model: "Kling O3",
    category: "Cinematic",
    prompt:
      "Autumn sunlight falls across a copper kettle on a stove. Push in on the reflections, then cut to a loaf of sourdough on the kitchen table.",
    assetId: "bb8e02e6-3ef2-5486-9f89-7a35b286d839",
    wallAssetId: "3c94a166-d50e-53e3-be04-0c08b344f2fb",
    posterAssetId: "e8f9a356-7953-5384-98ed-ae7ecc8295d6",
    width: 3852,
    height: 2152,
    posterHeight: 446,
    durationMs: 5042,
  },
  {
    id: "hillside-stories",
    title: "Hillside Stories",
    model: "Kling O3",
    category: "Nature",
    prompt:
      "Three men in flat caps lean on a mossy stone wall in the Irish countryside. Follow their gaze as one points across the green hills.",
    assetId: "42bd27fb-9d74-554f-884c-9e4df6635271",
    wallAssetId: "d2fb09dd-faae-5064-be19-fce8705836ce",
    posterAssetId: "b24d0acb-dc88-5e4b-a1b4-dc94344eb8c3",
    width: 3852,
    height: 2152,
    posterHeight: 446,
    durationMs: 5042,
  },
] as const;

export type VideoDropId = (typeof drops)[number]["id"];

export const videoDrops: SiteMediaSeed[] = drops.map(
  ({ id, title, model, category, prompt, assetId, wallAssetId, posterAssetId, durationMs }) => ({
    id,
    title,
    model,
    category,
    prompt,
    assetId,
    wallAssetId,
    posterAssetId,
    kind: "video",
    duration: `0:${String(Math.round(durationMs / 1000)).padStart(2, "0")}`,
    cost: 0,
    createdAt: "Aquile collection",
  }),
);

export const videoDropAssets = drops.flatMap<SeedAsset>((drop) => {
  function asset(id: string, file: string, width: number, height: number): SeedAsset {
    const localPath = `videos/${drop.id}/${file}`;
    const poster = file.endsWith(".jpg");
    return {
      id,
      localPath,
      storageKey: `site/${localPath}`,
      width,
      height,
      kind: poster ? "image" : "video",
      contentType: poster ? "image/jpeg" : "video/mp4",
      aspectRatio: "16:9",
      durationMs: poster ? null : drop.durationMs,
    };
  }
  return [
    asset(drop.assetId, "preview.mp4", drop.width, drop.height),
    asset(drop.wallAssetId, "preview-wall.mp4", 960, 540),
    asset(drop.posterAssetId, "poster.jpg", 800, drop.posterHeight),
  ];
});
