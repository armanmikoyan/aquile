update public.site_entries
set data = jsonb_set(data, '{items}', (
  select coalesce(jsonb_agg(item order by pos), '[]'::jsonb)
  from jsonb_array_elements(data->'items') with ordinality as entries(item,pos)
  where coalesce(item->>'id','') not in ('first-slide','copper-kettle','frontier-motion-05','frontier-motion-08')
)), updated_at = now()
where key = 'explore';

update public.site_entries
set data = data || $home${
  "wallColumns": [
    [
      {
        "id": "bridge-clash",
        "title": "Bridge Clash",
        "prompt": "Two sorcerers charging across a rain-slick stone bridge, purple and gold energy in their hands, floating towers beyond",
        "kind": "video",
        "category": "Cinematic",
        "model": "Aquile Motion Pro",
        "cost": 0.62,
        "duration": "0:21",
        "createdAt": "2 min ago",
        "assetId": "10000000-0000-4000-8000-000000000161",
        "wallAssetId": "10000000-0000-4000-8000-000000000162",
        "posterAssetId": "10000000-0000-4000-8000-000000000163"
      },
      {
        "id": "safari-selfie",
        "title": "Safari Selfie",
        "prompt": "Man in a field jacket with two lion cubs perched on his shoulders, golden savanna light, selfie framing",
        "kind": "video",
        "category": "Nature",
        "model": "Aquile Motion Turbo",
        "cost": 0.34,
        "duration": "0:16",
        "createdAt": "1 min ago",
        "assetId": "10000000-0000-4000-8000-000000000131",
        "wallAssetId": "10000000-0000-4000-8000-000000000132",
        "posterAssetId": "10000000-0000-4000-8000-000000000133"
      },
      {
        "id": "extra-time",
        "title": "Extra Time",
        "prompt": "Footballer in black tie and dress shirt striking a ball under stadium floodlights, night match, shallow depth of field",
        "kind": "video",
        "category": "Fashion",
        "model": "Aquile Motion 2",
        "cost": 0.51,
        "duration": "0:15",
        "createdAt": "12 min ago",
        "assetId": "10000000-0000-4000-8000-000000000011",
        "wallAssetId": "10000000-0000-4000-8000-000000000012",
        "posterAssetId": "10000000-0000-4000-8000-000000000013"
      }
    ],
    [
      {
        "id": "heli-drop",
        "title": "Heli Drop",
        "prompt": "Woman in white fur reaching toward the camera with a helicopter hovering over snowy mountain peaks at sunset",
        "kind": "video",
        "category": "Cinematic",
        "model": "Aquile Motion Turbo",
        "cost": 0.34,
        "duration": "0:13",
        "createdAt": "4 min ago",
        "assetId": "10000000-0000-4000-8000-000000000101",
        "wallAssetId": "10000000-0000-4000-8000-000000000102",
        "posterAssetId": "10000000-0000-4000-8000-000000000103"
      },
      {
        "id": "ashfield",
        "title": "Ashfield",
        "prompt": "Armored knight on a white horse riding through a burning battlefield, embers and smoke, anamorphic cinematic",
        "kind": "video",
        "category": "Cinematic",
        "model": "Aquile Motion Turbo",
        "cost": 0.34,
        "duration": "0:17",
        "createdAt": "1 hr ago",
        "assetId": "10000000-0000-4000-8000-000000000031",
        "wallAssetId": "10000000-0000-4000-8000-000000000032",
        "posterAssetId": "10000000-0000-4000-8000-000000000033"
      },
      {
        "id": "cold-coke",
        "title": "Cold Coke",
        "prompt": "Sweating can of Diet Coke floating toward the lens, woman walking a cobblestone street behind, shallow focus",
        "kind": "video",
        "category": "Fashion",
        "model": "Aquile Motion Turbo",
        "cost": 0.34,
        "duration": "0:09",
        "createdAt": "3 min ago",
        "assetId": "10000000-0000-4000-8000-000000000121",
        "wallAssetId": "10000000-0000-4000-8000-000000000122",
        "posterAssetId": "10000000-0000-4000-8000-000000000123"
      }
    ],
    [
      {
        "id": "sand-drift",
        "title": "Sand Drift",
        "prompt": "POV hands reaching toward a black SUV drifting across a palm-lined sand beach, dust kicking up, wide lens",
        "kind": "video",
        "category": "Nature",
        "model": "Aquile Motion Turbo",
        "cost": 0.34,
        "duration": "0:10",
        "createdAt": "8 min ago",
        "assetId": "10000000-0000-4000-8000-000000000081",
        "wallAssetId": "10000000-0000-4000-8000-000000000082",
        "posterAssetId": "10000000-0000-4000-8000-000000000083"
      },
      {
        "id": "cash-out",
        "title": "Cash Out",
        "prompt": "Purple-haired man in a sequined jacket holding stacks of cash in a dim bedroom, fisheye portrait, flash photography",
        "kind": "video",
        "category": "Portrait",
        "model": "Aquile Motion 2",
        "cost": 0.51,
        "duration": "0:15",
        "createdAt": "22 min ago",
        "assetId": "10000000-0000-4000-8000-000000000061",
        "wallAssetId": "10000000-0000-4000-8000-000000000062",
        "posterAssetId": "10000000-0000-4000-8000-000000000063"
      },
      {
        "id": "sunset-rider",
        "title": "Sunset Rider",
        "prompt": "Motorcyclist silhouetted against a burning sunset on a rooftop, city skyline, wide anamorphic tracking shot",
        "kind": "video",
        "category": "City",
        "model": "Aquile Motion Turbo",
        "cost": 0.34,
        "duration": "0:08",
        "createdAt": "30 min ago",
        "assetId": "10000000-0000-4000-8000-000000000051",
        "wallAssetId": "10000000-0000-4000-8000-000000000052",
        "posterAssetId": "10000000-0000-4000-8000-000000000053"
      }
    ],
    [
      {
        "id": "sea-dog",
        "title": "Sea Dog",
        "prompt": "Man in a pirate hat and vintage coat with ski goggles holding a wet dog in matching goggles on a boat, overcast sea",
        "kind": "video",
        "category": "Portrait",
        "model": "Aquile Motion Turbo",
        "cost": 0.34,
        "duration": "0:12",
        "createdAt": "6 min ago",
        "assetId": "10000000-0000-4000-8000-000000000091",
        "wallAssetId": "10000000-0000-4000-8000-000000000092",
        "posterAssetId": "10000000-0000-4000-8000-000000000093"
      },
      {
        "id": "castle-duel",
        "title": "Castle Duel",
        "prompt": "Two men in streetwear sparring in a stone castle courtyard, blue hair, overcast light, low handheld camera",
        "kind": "video",
        "category": "Fashion",
        "model": "Aquile Motion Turbo",
        "cost": 0.34,
        "duration": "0:12",
        "createdAt": "4 min ago",
        "assetId": "10000000-0000-4000-8000-000000000151",
        "wallAssetId": "10000000-0000-4000-8000-000000000152",
        "posterAssetId": "10000000-0000-4000-8000-000000000153"
      },
      {
        "id": "crosswalk",
        "title": "Crosswalk",
        "prompt": "Person with dreadlocks crossing a city street at golden hour, warm light on tall buildings, low tracking shot",
        "kind": "video",
        "category": "City",
        "model": "Aquile Motion Turbo",
        "cost": 0.34,
        "duration": "0:11",
        "createdAt": "5 min ago",
        "assetId": "10000000-0000-4000-8000-000000000111",
        "wallAssetId": "10000000-0000-4000-8000-000000000112",
        "posterAssetId": "10000000-0000-4000-8000-000000000113"
      }
    ],
    [
      {
        "id": "jet-set",
        "title": "Jet Set",
        "prompt": "Woman in an oversized cream coat with a long train boarding a private jet, flight attendant waiting on the stairs",
        "kind": "video",
        "category": "Fashion",
        "model": "Aquile Motion Turbo",
        "cost": 0.34,
        "duration": "0:07",
        "createdAt": "just now",
        "assetId": "10000000-0000-4000-8000-000000000171",
        "wallAssetId": "10000000-0000-4000-8000-000000000172",
        "posterAssetId": "10000000-0000-4000-8000-000000000173"
      },
      {
        "id": "cold-drop",
        "title": "Cold Drop",
        "prompt": "First-person leap from a plane over a burning snowbound village, smoke plumes and embers, anamorphic cinematic",
        "kind": "video",
        "category": "Cinematic",
        "model": "Aquile Motion Turbo",
        "cost": 0.34,
        "duration": "0:08",
        "createdAt": "1 hr ago",
        "assetId": "10000000-0000-4000-8000-000000000041",
        "wallAssetId": "10000000-0000-4000-8000-000000000042",
        "posterAssetId": "10000000-0000-4000-8000-000000000043"
      },
      {
        "id": "orange-room",
        "title": "Orange Room",
        "prompt": "Two men in tailored black and cream suits circling a suspended studio microphone against a tangerine backdrop, slow orbit",
        "kind": "video",
        "category": "Fashion",
        "model": "Aquile Motion Turbo",
        "cost": 0.34,
        "duration": "0:30",
        "createdAt": "18 min ago",
        "assetId": "10000000-0000-4000-8000-000000000021",
        "wallAssetId": "10000000-0000-4000-8000-000000000022",
        "posterAssetId": "10000000-0000-4000-8000-000000000023"
      }
    ]
  ],
  "videoItems": [
    {
      "id": "storm-cavalry",
      "title": "Storm Cavalry",
      "category": "Cinematic",
      "prompt": "Fly alongside silver riders above the clouds as a giant made of lightning rises through the formation.",
      "createdAt": "2026-06-23",
      "assetId": "07673f28-a1d1-5e94-ab08-dc164f6d6b81",
      "wallAssetId": "934e088c-0262-578d-bc80-c4945f276680",
      "posterAssetId": "26851eae-81b0-52e7-bd92-f17fc6e9e85e",
      "kind": "video",
      "model": "Seedance 2.0",
      "cost": 0,
      "duration": "0:10"
    },
    {
      "id": "polar-ignition",
      "title": "Polar Ignition",
      "category": "Cinematic",
      "prompt": "Start against the pistons of an ice crawler, then swing out across the snow as a blazing sphere lights the aurora.",
      "createdAt": "2026-06-23",
      "assetId": "3ba5438d-415c-5825-baad-b86a4e4ce26a",
      "wallAssetId": "517c1df3-1cf2-54e2-8ae2-f7652c8960f9",
      "posterAssetId": "df2289d0-898a-578a-b32c-29861fb2af08",
      "kind": "video",
      "model": "Seedance 2.0",
      "cost": 0,
      "duration": "0:15"
    },
    {
      "id": "clockwork-carnival",
      "title": "Clockwork Carnival",
      "category": "Abstract",
      "prompt": "Dive between striped tents and hot air balloons in a floating carnival as a giant wind-up clown lumbers into view.",
      "createdAt": "2026-06-23",
      "assetId": "f94e6771-f0fe-58bb-8f0b-377446959abf",
      "wallAssetId": "6095d94d-dcd8-5b55-961d-67286e5ad2af",
      "posterAssetId": "e6db7cec-7a46-529e-b282-a9fc4616b797",
      "kind": "video",
      "model": "Seedance 2.0",
      "cost": 0,
      "duration": "0:15"
    },
    {
      "id": "sky-platform",
      "title": "Sky Platform",
      "category": "City",
      "prompt": "Follow a technician sprinting across a floating structure as huge metal panels fold open underfoot against a pastel sky.",
      "createdAt": "2026-06-23",
      "assetId": "8a704841-6a08-5d27-a8fa-311ce46538b2",
      "wallAssetId": "2a4852aa-a25c-517a-9417-75e2c59f26ed",
      "posterAssetId": "2dc93630-df59-5b38-88c7-76aac60a38ed",
      "kind": "video",
      "model": "Seedance 2.0",
      "cost": 0,
      "duration": "0:15"
    },
    {
      "id": "cosmic-manta",
      "title": "Cosmic Manta",
      "category": "Space",
      "prompt": "Skim the shimmering skin of a giant manta, then pull back to reveal it flying through a space station under fire.",
      "createdAt": "2026-06-23",
      "assetId": "af078aec-1aef-5884-bc02-c62c7d27bc02",
      "wallAssetId": "bca9c819-f0f6-57ba-a150-e0951efe4cb1",
      "posterAssetId": "c3141e87-23fa-55e4-988e-bdf653da7fbf",
      "kind": "video",
      "model": "Seedance 2.0",
      "cost": 0,
      "duration": "0:10"
    },
    {
      "id": "crystal-descent",
      "title": "Crystal Descent",
      "category": "Cinematic",
      "prompt": "Follow a rider weaving through turquoise crystal pillars as the hull of a falling starship begins to break apart overhead.",
      "createdAt": "2026-06-23",
      "assetId": "5dddb354-ec38-5f62-9d08-b70e3d8b9128",
      "wallAssetId": "a8d98714-4101-5d1a-af38-02dee546607a",
      "posterAssetId": "72074e2c-c1a6-58a7-9c27-b5e21ff7f6fa",
      "kind": "video",
      "model": "Seedance 2.0",
      "cost": 0,
      "duration": "0:15"
    },
    {
      "id": "pink-pursuit",
      "title": "Pink Pursuit",
      "category": "Abstract",
      "prompt": "Race low over bright green grass with a tiny blue-suited runner as a giant pink creature bounds after him.",
      "createdAt": "2026-06-23",
      "assetId": "2b76b4af-d78c-59f3-a783-a47b63b83b1e",
      "wallAssetId": "cff18176-dbc8-5c3b-9e81-529d78e6e52e",
      "posterAssetId": "a415600b-573a-5523-b417-de341878ea30",
      "kind": "video",
      "model": "Seedance 2.0",
      "cost": 0,
      "duration": "0:15"
    },
    {
      "id": "plasma-tide",
      "title": "Plasma Tide",
      "category": "Space",
      "prompt": "Skim a sea of golden plasma as bolts of blue lightning trace the rim of a black hole. Accelerate into the vortex.",
      "createdAt": "2026-06-23",
      "assetId": "275e2ba0-ffaa-529f-9435-460e3087d9e3",
      "wallAssetId": "eab3f2b8-b126-5600-8ec5-4e959ca29779",
      "posterAssetId": "a14efa3c-266a-5fb5-9c3d-80ca3759e684",
      "kind": "video",
      "model": "Seedance 2.0",
      "cost": 0,
      "duration": "0:15"
    },
    {
      "id": "brass-dragonfly",
      "title": "Brass Dragonfly",
      "category": "Nature",
      "prompt": "Orbit a tiny mechanical dragonfly skimming over a sunlit pond. Catch the glint of brass gears as it darts past tall reeds.",
      "createdAt": "2026-06-22",
      "assetId": "89685aaf-a87f-54f2-8603-0ca926b01e30",
      "wallAssetId": "c3745336-4970-5bd8-b3f9-23bbb1d9988e",
      "posterAssetId": "b4dbbff0-dc64-56d5-9f8e-78875b7ef2c5",
      "kind": "video",
      "model": "Seedance 2.0",
      "cost": 0,
      "duration": "0:15"
    },
    {
      "id": "gold-circuit",
      "title": "Gold Circuit",
      "category": "Cinematic",
      "prompt": "Begin on gold circuitry lighting up under skin. Pull back to reveal a cyborg sprinting through a laboratory wall in a shower of sparks.",
      "createdAt": "2026-06-23",
      "assetId": "f5731f96-d912-5351-83bd-a76d9a92f8b4",
      "wallAssetId": "bc03ed42-88dc-5a2c-a7b8-8a7e2bc90e93",
      "posterAssetId": "03aafa96-5c05-5150-ac3c-0f6c5d2d6fdc",
      "kind": "video",
      "model": "Seedance 2.0",
      "cost": 0,
      "duration": "0:10"
    }
  ]
}$home$::jsonb, updated_at = now()
where key = 'home';
