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
  // @mansuronn https://higgsfield.ai/publications/f50c7964-3b02-480b-a6a8-4c57413cc0c1
  {
    id: "iris-shift",
    title: "Iris Shift",
    category: "Abstract",
    prompt:
      "Fill the frame with one eye. Keep the camera close as the iris splits into smaller pupils and the reflections tremble.",
    createdAt: "2026-06-22",
    assetId: "5b798a78-37ef-5ac4-b9e1-5e0604b749ae",
    wallAssetId: "4bfc69de-19f2-53a3-901c-e1ee987a1c7b",
    posterAssetId: "8060cce4-c00c-5899-8cbb-4633dcf90c7e",
    durationMs: 6042,
    aspectRatio: "16:9",
  },
  // @ramzigalimov https://higgsfield.ai/publications/ffc911d8-b171-4e89-bd74-602f1fd78990
  {
    id: "tiny-kingdom",
    title: "Tiny Kingdom",
    category: "Nature",
    prompt:
      "Fly between flowers at insect height and follow miniature riders on dragonflies as they dart into a battle above the forest floor.",
    createdAt: "2026-06-23",
    assetId: "675eeff2-865f-59bb-b034-fb65929c0755",
    wallAssetId: "998558f5-dc0b-53fe-bba1-e4214bf2ab05",
    posterAssetId: "4c91b592-5bf9-537d-8272-73bdd93f5d39",
    durationMs: 10000,
    aspectRatio: "16:9",
  },
  // @gani_kurkutov https://higgsfield.ai/publications/a1ca7410-e5f0-4053-8809-bd6fc5a207ff
  {
    id: "cosmic-manta",
    title: "Cosmic Manta",
    category: "Space",
    prompt:
      "Skim the shimmering skin of a giant manta, then pull back to reveal it flying through a space station under fire.",
    createdAt: "2026-06-23",
    assetId: "af078aec-1aef-5884-bc02-c62c7d27bc02",
    wallAssetId: "bca9c819-f0f6-57ba-a150-e0951efe4cb1",
    posterAssetId: "c3141e87-23fa-55e4-988e-bdf653da7fbf",
    durationMs: 10042,
    aspectRatio: "21:9",
  },
  // @ramzigalimov https://higgsfield.ai/publications/caccbf32-8dc2-4ec4-aa4b-921a757aa513
  {
    id: "gold-circuit",
    title: "Gold Circuit",
    category: "Cinematic",
    prompt:
      "Begin on gold circuitry lighting up under skin. Pull back to reveal a cyborg sprinting through a laboratory wall in a shower of sparks.",
    createdAt: "2026-06-23",
    assetId: "f5731f96-d912-5351-83bd-a76d9a92f8b4",
    wallAssetId: "bc03ed42-88dc-5a2c-a7b8-8a7e2bc90e93",
    posterAssetId: "03aafa96-5c05-5150-ac3c-0f6c5d2d6fdc",
    durationMs: 10042,
    aspectRatio: "16:9",
  },
  // @wazowski https://higgsfield.ai/publications/e32ab1d4-4fa7-4f92-8924-f84ef70293ff
  {
    id: "prism-portrait",
    title: "Prism Portrait",
    category: "Portrait",
    prompt:
      "Hold a portrait steady as the frame fractures like glass. Show a different transformation of the same person inside each shard.",
    createdAt: "2026-06-23",
    assetId: "6470509a-26db-5a6a-9abb-a48c5b1f8f94",
    wallAssetId: "ae4008cf-a668-5b83-93fe-9412cc3babe1",
    posterAssetId: "8babac27-6547-58f0-9691-da290d945bb1",
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  // @dxkonay https://higgsfield.ai/publications/f7453abe-21d1-42eb-872c-7795316e4cdf
  {
    id: "paper-fox",
    title: "Paper Fox",
    category: "Abstract",
    prompt:
      "Turn a landscape into layered cut paper. Follow a fox through a red gate as autumn leaves sweep across the lens for each transition.",
    createdAt: "2026-06-23",
    assetId: "9162e8ea-29ba-548d-abc9-3411b690c5cb",
    wallAssetId: "4a5ed63d-29f9-5eea-b51d-5d4ee3d105b1",
    posterAssetId: "52ab2b1e-9e9e-5c82-8c1a-b1077fa3d108",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @kavkaz https://higgsfield.ai/publications/a77d7392-37d5-4b0c-8005-148012705186
  {
    id: "lost-map",
    title: "Lost Map",
    category: "Cinematic",
    prompt:
      "Stage a playful animated exchange at a jungle temple. A glowing treasure map goes missing and a little tree creature gives a guilty wave.",
    createdAt: "2026-06-22",
    assetId: "35ee98c7-3914-5852-9eea-4d406b54d7d9",
    wallAssetId: "1ea992ee-1f54-57ce-b5be-03551baadd6c",
    posterAssetId: "5fa5f6c9-46be-5a87-97d6-74fab167cbff",
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  // @wazowski https://higgsfield.ai/publications/fde4a05b-0fd4-43c9-bc72-ec55899561c2
  {
    id: "nebula-rush",
    title: "Nebula Rush",
    category: "Space",
    prompt:
      "Start close on a face flying through a glowing nebula. Orbit halfway around the subject and race toward the planet ahead.",
    createdAt: "2026-06-23",
    assetId: "98364f41-936d-52f4-a43f-fddc35b1a529",
    wallAssetId: "3e746d9d-3a99-572f-8a87-64eff4de4367",
    posterAssetId: "854850a1-9d20-52ff-8874-e85b772206a3",
    durationMs: 12042,
    aspectRatio: "16:9",
  },
  // @kavkaz https://higgsfield.ai/publications/4e00af0b-f96e-4138-b01e-b7dac61094f4
  {
    id: "first-slide",
    title: "First Slide",
    category: "Cinematic",
    prompt:
      "Animate a tiny robot facing a giant playground slide. Show fear through its trembling antenna, then delight as it reaches the bottom.",
    createdAt: "2026-06-22",
    assetId: "be5343e3-7a56-5a81-abeb-8868b0dd0513",
    wallAssetId: "f7db6732-41e9-5b98-aa05-fbb10f19cb5d",
    posterAssetId: "c05bd735-66bb-5a10-a5c4-0225f774f9b5",
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  // @ramzigalimov https://higgsfield.ai/publications/d8a0d440-726b-4254-a6b8-3e630ed8d3c2
  {
    id: "jade-flight",
    title: "Jade Flight",
    category: "Nature",
    prompt: "Follow an iridescent feathered serpent at full speed over golden pyramids and through dense green jungle.",
    createdAt: "2026-06-23",
    assetId: "0389fcab-274d-5f39-8b0a-d1134e50208e",
    wallAssetId: "8d65074c-28e7-53c0-a3b1-31b08be95adf",
    posterAssetId: "54aba969-c60d-55c7-bd1e-1a2cc0624f48",
    durationMs: 10000,
    aspectRatio: "16:9",
  },
  // @ramzigalimov https://higgsfield.ai/publications/496fb23f-7c7e-49e1-869b-ed07ccb9ac09
  {
    id: "aurora-rider",
    title: "Aurora Rider",
    category: "Space",
    prompt:
      "Place a rider on a translucent flying creature. Track the silhouette through veils of jade light into the open sky.",
    createdAt: "2026-06-23",
    assetId: "46f2c3ae-b63e-549c-bf8a-176b68076e7c",
    wallAssetId: "d991b475-73da-5504-9e19-0d9487af0b8a",
    posterAssetId: "3de1cc47-bd02-5335-9a30-bf8c5ed6b6a5",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @kavkaz https://higgsfield.ai/publications/35216c77-6380-4386-aa79-3aee95a96935
  {
    id: "pyramids-awake",
    title: "Pyramids Awake",
    category: "Cinematic",
    prompt:
      "Film a landmark from a helicopter. Let the pyramids unfold into giant machines as sand pours off their moving armor.",
    createdAt: "2026-06-22",
    assetId: "1d444255-9085-5b4e-8e35-ce0fcaca21f1",
    wallAssetId: "d92bbd32-2ffd-5ae4-b998-0df9e9642caf",
    posterAssetId: "bcedcc52-950e-5be5-903e-d2f213052b70",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @kavkaz https://higgsfield.ai/publications/9b425fc8-d3d0-4ef4-ae16-b2e76b72e6d3
  {
    id: "reef-dive",
    title: "Reef Dive",
    category: "Nature",
    prompt:
      "Dive through an alien reef in one smooth first-person take. Weave between glowing sea plants and follow the shafts of sunlight.",
    createdAt: "2026-06-22",
    assetId: "76d29dfe-bcf7-5ea2-8d8b-8bf8c6777303",
    wallAssetId: "132c1b1b-cf31-5807-a1d0-70d16b7b9d6d",
    posterAssetId: "1508ce11-be60-5863-a7e2-1802b8b7e6d8",
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  // @kavkaz https://higgsfield.ai/publications/22b90573-372b-4d75-874e-d9a7aab782eb
  {
    id: "petal-blade",
    title: "Petal Blade",
    category: "Cinematic",
    prompt:
      "A warrior stops and drives a sword into the ground. Track the wave of pink blossoms spreading across the battlefield.",
    createdAt: "2026-06-22",
    assetId: "eb2d392c-d28e-5107-9a40-349e54f8c866",
    wallAssetId: "0fa23a81-d3fa-5494-affd-d72bf69d40b6",
    posterAssetId: "edaf990f-9b86-5a9b-81a9-1c30d093e531",
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  // @ramzigalimov https://higgsfield.ai/publications/1caad15f-e537-4e09-9d1b-fd547216442c
  {
    id: "sky-platform",
    title: "Sky Platform",
    category: "City",
    prompt:
      "Follow a technician sprinting across a floating structure as huge metal panels fold open underfoot against a pastel sky.",
    createdAt: "2026-06-23",
    assetId: "8a704841-6a08-5d27-a8fa-311ce46538b2",
    wallAssetId: "2a4852aa-a25c-517a-9417-75e2c59f26ed",
    posterAssetId: "2dc93630-df59-5b38-88c7-76aac60a38ed",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @ramzigalimov https://higgsfield.ai/publications/7c7a7488-502b-476e-a12f-e72373810452
  {
    id: "glacier-giant",
    title: "Glacier Giant",
    category: "Nature",
    prompt:
      "Begin on a frozen landscape and let a mountain-sized figure rise from the ice. Follow the avalanche as the glacier breaks apart.",
    createdAt: "2026-06-22",
    assetId: "01c5ab06-d7b7-5e39-a8d4-53b26483d07b",
    wallAssetId: "6a9b9dd9-cc85-535c-8f48-02b28bafd8e7",
    posterAssetId: "412e4536-e5ca-57d5-a539-a337ce3661bc",
    durationMs: 10042,
    aspectRatio: "16:9",
  },
  // @ramzigalimov https://higgsfield.ai/publications/2cc236f4-8650-4c22-9587-ae37f5e1be6e
  {
    id: "golden-barrier",
    title: "Golden Barrier",
    category: "Cinematic",
    prompt:
      "Show a glowing shield cracking above a stone fortress. Cut to the defenders holding it together as sparks rain down.",
    createdAt: "2026-06-22",
    assetId: "891290ee-bee5-5ad0-86d2-f54487ba375c",
    wallAssetId: "d8298ed5-342a-511a-8494-f3cbb7810759",
    posterAssetId: "b8cb808a-c3f4-5e6e-8ea2-e79b95fae601",
    durationMs: 10042,
    aspectRatio: "16:9",
  },
  // @aiaal https://higgsfield.ai/publications/da7f4aa6-0a92-4a80-a623-d8b1b65aae46
  {
    id: "dragon-unbound",
    title: "Dragon Unbound",
    category: "Cinematic",
    prompt:
      "Follow trails of light across an ice field until they converge into two glowing eyes. Pull out as a dragon breaks free.",
    createdAt: "2026-06-23",
    assetId: "fd05dfe8-319c-5c6e-8093-feb1a9afd28e",
    wallAssetId: "53889680-7643-54d4-bffa-bfd540fa5b0f",
    posterAssetId: "1a74d094-6844-5478-9e70-864708152719",
    durationMs: 15042,
    aspectRatio: "21:9",
  },
  // @dxkonay https://higgsfield.ai/publications/bfe5d916-2cde-4f12-b4ea-3a91f7423193
  {
    id: "boss-level",
    title: "Boss Level",
    category: "Cinematic",
    prompt:
      "Turn a character portrait into a third-person game encounter. Follow a swordsman across a flooded hall toward a stone giant beneath stained glass.",
    createdAt: "2026-06-23",
    assetId: "c031832c-f808-5891-98ac-9e8858fec027",
    wallAssetId: "e647d010-a1c9-53ff-b465-f97d2b049b02",
    posterAssetId: "98c4fa28-aa1f-5547-891d-158b52e10dd6",
    durationMs: 15042,
    aspectRatio: "16:9",
  },
  // @ramzigalimov https://higgsfield.ai/publications/7ba000e9-9988-49b8-8b30-f8acf0dfd5e9
  {
    id: "fleet-collision",
    title: "Fleet Collision",
    category: "Space",
    prompt:
      "Weave through two fleets battling above a planet and follow a beam of white light toward a colossal mothership.",
    createdAt: "2026-06-23",
    assetId: "4b29f42b-562a-579f-8002-b6b5c4ca5c60",
    wallAssetId: "a0a6579d-3e0d-5c7f-9026-96070cee0c58",
    posterAssetId: "cab23be8-70b0-50fc-8a09-1d3519100442",
    durationMs: 10042,
    aspectRatio: "16:9",
  },
] as const;
export const communityVideos: SiteMediaSeed[] = clips.map(({ durationMs, aspectRatio: _aspectRatio, ...clip }) => ({
  ...clip,
  kind: "video",
  model: "Seedance 2.0",
  cost: 0,
  duration: "0:" + String(Math.round(durationMs / 1000)).padStart(2, "0"),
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
