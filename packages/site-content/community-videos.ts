import type { SeedAsset, SiteMediaSeed } from "./types";

// Higgsfield Seedance 4K community selections. Prompts are descriptions of the shots.
const clips = [
  // @ramzigalimov https://higgsfield.ai/publications/c26918a9-e218-41ba-8bba-1e06333d7fc4
  {
    id: "sunlit-wings",
    title: "Sunlit Wings",
    category: "Nature",
    prompt:
      "Follow a blue butterfly between shafts of sunlight in a green forest. Slow to a close orbit as a parrot catches its wing.",
    createdAt: "2026-06-23",
    assetId: "33bb30bf-4f2a-5075-9ea1-da05e3af0bca",
    wallAssetId: "f1375f88-50c0-5c6f-ac47-7b26226d6967",
    posterAssetId: "af544500-ab85-555d-b7da-cf4c776ad94d",
    durationMs: 10042,
    aspectRatio: "16:9",
  },
  // @johnyboy_ai https://higgsfield.ai/publications/525d7c25-8c53-4fa7-8489-e3478dd2e5cb
  {
    id: "firefly-run",
    title: "Firefly Run",
    category: "Cinematic",
    prompt:
      "From the handlebars of a hoverbike, race through a fluorescent mushroom forest. Slow down as an iridescent insect glides just ahead of the visor.",
    createdAt: "2026-06-23",
    assetId: "7e185f74-71c8-5406-a6eb-5ad1f36c0964",
    wallAssetId: "e5f42eea-09cb-5be0-853d-f4870e9ff253",
    posterAssetId: "8ff2734f-59a0-5c3d-818b-3d8fbabe4c4a",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @gani_kurkutov https://higgsfield.ai/publications/095b7644-7b22-4ed6-9be2-01ec0d6570bd
  {
    id: "storm-cavalry",
    title: "Storm Cavalry",
    category: "Cinematic",
    prompt: "Fly alongside silver riders above the clouds as a giant made of lightning rises through the formation.",
    createdAt: "2026-06-23",
    assetId: "07673f28-a1d1-5e94-ab08-dc164f6d6b81",
    wallAssetId: "934e088c-0262-578d-bc80-c4945f276680",
    posterAssetId: "26851eae-81b0-52e7-bd92-f17fc6e9e85e",
    durationMs: 10042,
    aspectRatio: "16:9",
  },
  // @gani_kurkutov https://higgsfield.ai/publications/810c019e-340e-4a30-8864-3edc848836bf
  {
    id: "clockwork-carnival",
    title: "Clockwork Carnival",
    category: "Abstract",
    prompt:
      "Dive between striped tents and hot air balloons in a floating carnival as a giant wind-up clown lumbers into view.",
    createdAt: "2026-06-23",
    assetId: "f94e6771-f0fe-58bb-8f0b-377446959abf",
    wallAssetId: "6095d94d-dcd8-5b55-961d-67286e5ad2af",
    posterAssetId: "e6db7cec-7a46-529e-b282-a9fc4616b797",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @manyer https://higgsfield.ai/publications/05176ee6-d87a-4f03-84d5-9cbfe385ca44
  {
    id: "canopy-rivals",
    title: "Canopy Rivals",
    category: "Nature",
    prompt:
      "Track two monkeys racing along a branch in the late afternoon. Cut close as they face off and shake the leaves.",
    createdAt: "2026-06-22",
    assetId: "ab57d432-772e-5532-bd18-26c252e149b1",
    wallAssetId: "401f442d-5800-5c60-a6a3-c0c7ef9e2ea0",
    posterAssetId: "1b3b7cfc-93c4-540c-989e-74bf477cdf08",
    durationMs: 10042,
    aspectRatio: "16:9",
  },
  // @mansuronn https://higgsfield.ai/publications/bb2349ba-e76e-4e7a-bd03-4adf3a666641
  {
    id: "brass-dragonfly",
    title: "Brass Dragonfly",
    category: "Nature",
    prompt:
      "Orbit a tiny mechanical dragonfly skimming over a sunlit pond. Catch the glint of brass gears as it darts past tall reeds.",
    createdAt: "2026-06-22",
    assetId: "89685aaf-a87f-54f2-8603-0ca926b01e30",
    wallAssetId: "c3745336-4970-5bd8-b3f9-23bbb1d9988e",
    posterAssetId: "b4dbbff0-dc64-56d5-9f8e-78875b7ef2c5",
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  // @ramzigalimov https://higgsfield.ai/publications/38432895-ce1c-40ff-bb8a-89432df2982a
  {
    id: "orbital-fracture",
    title: "Orbital Fracture",
    category: "Space",
    prompt:
      "Float alongside an astronaut as a planet fractures behind him. Push close to the visor and catch the change in his expression.",
    createdAt: "2026-06-23",
    assetId: "8ef1d2cd-a8e2-5db1-95ff-f466121bceef",
    wallAssetId: "a870d3c7-c765-52b4-b229-7068eff1bdc0",
    posterAssetId: "33751615-72e3-5650-9184-12ddac7fca96",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @mansuronn https://higgsfield.ai/publications/0d7269db-17d0-414b-a07d-bb9b6af47c06
  {
    id: "thunder-pass",
    title: "Thunder Pass",
    category: "Cinematic",
    prompt:
      "Chase a dragon rider through a snowstorm between granite spires. Let lightning reveal a much larger creature in the fog.",
    createdAt: "2026-06-23",
    assetId: "42ba3b72-6b58-5604-9c41-cff6c7ce16bc",
    wallAssetId: "b68cc964-36af-5e73-baa5-0cfc84996fa4",
    posterAssetId: "193c8ce2-6049-5306-b582-7f3c3ba9420b",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @gavais https://higgsfield.ai/publications/6947a761-8156-4ad8-943e-328233ee3182
  {
    id: "crystal-descent",
    title: "Crystal Descent",
    category: "Cinematic",
    prompt:
      "Follow a rider weaving through turquoise crystal pillars as the hull of a falling starship begins to break apart overhead.",
    createdAt: "2026-06-23",
    assetId: "5dddb354-ec38-5f62-9d08-b70e3d8b9128",
    wallAssetId: "a8d98714-4101-5d1a-af38-02dee546607a",
    posterAssetId: "72074e2c-c1a6-58a7-9c27-b5e21ff7f6fa",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @kavkaz https://higgsfield.ai/publications/68f8941e-8327-4664-b42e-a5c7e405d982
  {
    id: "plasma-tide",
    title: "Plasma Tide",
    category: "Space",
    prompt:
      "Skim a sea of golden plasma as bolts of blue lightning trace the rim of a black hole. Accelerate into the vortex.",
    createdAt: "2026-06-23",
    assetId: "275e2ba0-ffaa-529f-9435-460e3087d9e3",
    wallAssetId: "eab3f2b8-b126-5600-8ec5-4e959ca29779",
    posterAssetId: "a14efa3c-266a-5fb5-9c3d-80ca3759e684",
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  // @johnyboy_ai https://higgsfield.ai/publications/60324fb5-f1f9-4245-aa73-8bedb6db0a59
  {
    id: "sporefall",
    title: "Sporefall",
    category: "Cinematic",
    prompt:
      "Track a battered truck through a forest of giant violet mushrooms as a fiery object drops through the canopy.",
    createdAt: "2026-06-23",
    assetId: "062094cc-57b4-537f-aabb-49aa41e8c007",
    wallAssetId: "1d123616-6019-5ec4-b5ef-ca44276987d1",
    posterAssetId: "558e0bee-cc9b-553f-8abd-b75bda16f599",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @manyer https://higgsfield.ai/publications/f65ba030-ddbf-4ab9-bed1-1915c1087904
  {
    id: "silk-and-wings",
    title: "Silk and Wings",
    category: "Fashion",
    prompt:
      "Slowly bring a model into focus behind a pale butterfly. Let it settle against her lips as the camera comes to rest.",
    createdAt: "2026-06-23",
    assetId: "154d7466-78cd-5841-9cf4-241e5e684cd0",
    wallAssetId: "2fe6d0d8-92cd-596f-9957-49d8262f5f21",
    posterAssetId: "d71ba41d-49bb-5e62-8877-698384dd9a60",
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  // @manyer https://higgsfield.ai/publications/20a8b4e4-a2ee-4e9c-8d37-0eeafecfbf69
  {
    id: "pink-pursuit",
    title: "Pink Pursuit",
    category: "Abstract",
    prompt:
      "Race low over bright green grass with a tiny blue-suited runner as a giant pink creature bounds after him.",
    createdAt: "2026-06-23",
    assetId: "2b76b4af-d78c-59f3-a783-a47b63b83b1e",
    wallAssetId: "cff18176-dbc8-5c3b-9e81-529d78e6e52e",
    posterAssetId: "a415600b-573a-5523-b417-de341878ea30",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @manyer https://higgsfield.ai/publications/13efe85e-0712-4e70-ab17-51c50902d41d
  {
    id: "above-the-neon",
    title: "Above the Neon",
    category: "City",
    prompt:
      "Two armored figures reach for each other beneath neon signs. Rise with them as they lift off and clear the skyline.",
    createdAt: "2026-06-22",
    assetId: "68473b7e-0c9d-5ace-877d-9695b3693e39",
    wallAssetId: "2bc71a26-9d02-5311-a5a8-9216b9919978",
    posterAssetId: "565e2c0c-1730-58ec-890a-4c6fffd5fc59",
    durationMs: 10042,
    aspectRatio: "16:9",
  },
  // @gani_kurkutov https://higgsfield.ai/publications/b0a644e9-829f-4391-a854-3b421656b02b
  {
    id: "polar-ignition",
    title: "Polar Ignition",
    category: "Cinematic",
    prompt:
      "Start against the pistons of an ice crawler, then swing out across the snow as a blazing sphere lights the aurora.",
    createdAt: "2026-06-23",
    assetId: "3ba5438d-415c-5825-baad-b86a4e4ce26a",
    wallAssetId: "517c1df3-1cf2-54e2-8ae2-f7652c8960f9",
    posterAssetId: "df2289d0-898a-578a-b32c-29861fb2af08",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @sofivaaa1 https://higgsfield.ai/publications/7086ee9a-d033-47bf-8607-d57fad8d8654
  {
    id: "breach",
    title: "Breach",
    category: "Nature",
    prompt:
      "Start underwater, inches from the eye of a sea leviathan. Break through the surface with it as enormous tentacles rise from the waves.",
    createdAt: "2026-06-23",
    assetId: "4d6eccfa-513a-5eef-a459-8e9cece2426e",
    wallAssetId: "5a79e973-42d5-5aa1-8d81-e72014ba3c55",
    posterAssetId: "e80b90d6-617f-5061-a06e-4166fe98511d",
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  // @johnyboy_ai https://higgsfield.ai/publications/5d4cb99a-da91-40af-8000-f7b8259fa2ac
  {
    id: "abyssal-light",
    title: "Abyssal Light",
    category: "Cinematic",
    prompt:
      "Trail a heavy drilling rover across a dark ocean floor. Its lamps sweep across a giant glowing eye in the deep.",
    createdAt: "2026-06-23",
    assetId: "75787715-f8ff-5a7e-91a0-b6d7a9bcfd63",
    wallAssetId: "3487350e-e7a3-5dc9-8b4d-fcd4112aef74",
    posterAssetId: "436b5593-51bd-565e-bbc1-9290a0b746a7",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @camry300kamenkelipampetkizeinba https://higgsfield.ai/publications/7e1820c8-3e99-4ba7-bb51-2787f77e74b5
  {
    id: "shield-burst",
    title: "Shield Burst",
    category: "Space",
    prompt: "Follow a pilot diving between warships. Catch a cyan shield lighting up as it deflects an incoming blast.",
    createdAt: "2026-06-23",
    assetId: "d7635b36-2c75-5257-900e-a6e01704a75c",
    wallAssetId: "5f221d74-f1db-594a-8b1b-1aba0d3dd867",
    posterAssetId: "731d5a6a-7d72-5c04-882d-57b3d7da1301",
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  // @kavkaz https://higgsfield.ai/publications/446804ce-ce29-4acf-998c-56138c753583
  {
    id: "night-express",
    title: "Night Express",
    category: "Cinematic",
    prompt: "Run along the roof of a speeding train as tunnels open onto a succession of impossible landscapes.",
    createdAt: "2026-06-23",
    assetId: "885faf8c-9982-5006-87aa-ad71eb1f6a77",
    wallAssetId: "ffdacc91-db91-5352-b73b-9ea4056c14d9",
    posterAssetId: "e68cc55c-8047-5456-b1bd-20a299f301cf",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @johnyboy_ai https://higgsfield.ai/publications/434c8f23-1c5a-4177-b7ae-8249c3bc98f1
  {
    id: "gravity-well",
    title: "Gravity Well",
    category: "Cinematic",
    prompt: "Chase a brass steam hauler through floating rocks as a golden singularity bends the sky above the road.",
    createdAt: "2026-06-23",
    assetId: "eb404be3-0aa8-596b-88b6-ce744e5bf259",
    wallAssetId: "d2ea4d96-dc51-54ba-817d-598297c63ea1",
    posterAssetId: "ea112c43-b047-55ef-8a13-cda475ba98c9",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
] as const;
export const communityVideos: SiteMediaSeed[] = clips.map(({ durationMs, aspectRatio: _aspectRatio, ...clip }) => ({
  ...clip,
  kind: "video",
  model: "Seedance 2.0",
  cost: 0,
  duration: "0:" + Math.round(durationMs / 1000),
}));
export const communityAssets = clips.flatMap<SeedAsset>((clip) => {
  const wide = clip.aspectRatio === "21:9";
  function asset(id: string, file: string, master = false): SeedAsset {
    const poster = file.endsWith(".jpg");
    const localPath = `videos/${clip.id}/${file}`;
    return {
      id,
      localPath,
      storageKey: `site/${localPath}`,
      kind: poster ? "image" : "video",
      contentType: poster ? "image/jpeg" : "video/mp4",
      aspectRatio: clip.aspectRatio,
      width: master ? (wide ? 3360 : 2560) : wide ? 1008 : 960,
      height: master ? 1440 : wide ? 432 : 540,
      durationMs: poster ? null : clip.durationMs,
    };
  }
  return [
    asset(clip.assetId, "preview.mp4", true),
    asset(clip.wallAssetId, "preview-wall.mp4"),
    asset(clip.posterAssetId, "poster.jpg"),
  ];
});
