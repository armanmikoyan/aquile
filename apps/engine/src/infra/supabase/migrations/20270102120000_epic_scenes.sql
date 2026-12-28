insert into public.media_assets (
  id, owner_user_id, kind, origin, content_type, size_bytes, storage_key, width, height, aspect_ratio, completed_at
) values
  ('e1509bcc-d72a-52ef-b9d1-03dda17d9c88', null, 'image', 'generated', 'image/webp', 393056, 'site/images/collection/eclipse-diver.webp', 1024, 1536, '2:3', now()),
  ('1646a352-8a7b-5a68-b59a-54c1e11582a4', null, 'image', 'generated', 'image/webp', 565052, 'site/images/collection/moss-crown.webp', 1536, 1024, '3:2', now()),
  ('ec98b214-d5a8-5ff2-8bfb-df231b575939', null, 'image', 'generated', 'image/webp', 563220, 'site/images/collection/tunnel-pursuit.webp', 1254, 1254, '1:1', now()),
  ('8fca4c83-b660-52fd-ac8d-75cd9b583ab2', null, 'image', 'generated', 'image/webp', 660376, 'site/images/collection/blue-reckoning.webp', 941, 1672, '9:16', now()),
  ('d11408b2-b363-58a9-bd97-e7add9d412ae', null, 'image', 'generated', 'image/webp', 476820, 'site/images/collection/rings-of-ice.webp', 1672, 941, '16:9', now()),
  ('5799a373-5eea-552e-8c03-b2875bda5d7d', null, 'image', 'generated', 'image/webp', 616258, 'site/images/collection/canopy-acrobat.webp', 1024, 1536, '2:3', now()),
  ('f9b0882c-eda4-5624-8808-a4b4e60bea3c', null, 'image', 'generated', 'image/webp', 368080, 'site/images/collection/midair-exchange.webp', 1536, 1024, '3:2', now()),
  ('d7418620-9c31-52d9-90a4-307ddfa3cf83', null, 'image', 'generated', 'image/webp', 664560, 'site/images/collection/vermilion-blast.webp', 1254, 1254, '1:1', now()),
  ('a4afc5eb-f3f6-5fb8-a306-18c3e0b2925d', null, 'image', 'generated', 'image/webp', 468588, 'site/images/collection/europa-beacon.webp', 941, 1672, '9:16', now()),
  ('a7832501-a144-5cbc-bdd6-5378e3cca20c', null, 'image', 'generated', 'image/webp', 416524, 'site/images/collection/night-scout.webp', 1672, 941, '16:9', now()),
  ('3d25fc50-4215-54a8-a4b1-53e4dcafe37e', null, 'image', 'generated', 'image/webp', 431744, 'site/images/collection/downhill-rush.webp', 1024, 1536, '2:3', now()),
  ('92fe2cf6-9c9f-5e66-992b-fa14b87dfd39', null, 'image', 'generated', 'image/webp', 392576, 'site/images/collection/ash-cathedral.webp', 1536, 1024, '3:2', now()),
  ('21704abc-0a90-5b25-9f03-dd66a24d1bf1', null, 'image', 'generated', 'image/webp', 401734, 'site/images/collection/photon-sail.webp', 1254, 1254, '1:1', now()),
  ('4e85d0db-e255-56f1-81b3-3c4122f20853', null, 'image', 'generated', 'image/webp', 278140, 'site/images/collection/rainforest-jewel.webp', 941, 1672, '9:16', now()),
  ('e097458a-4b4f-53fe-8b5a-06017b522e7f', null, 'image', 'generated', 'image/webp', 487360, 'site/images/collection/rotor-wash.webp', 1672, 941, '16:9', now()),
  ('6d32b7dc-6147-532a-bfff-31399759548a', null, 'image', 'generated', 'image/webp', 625354, 'site/images/collection/white-roar.webp', 1024, 1536, '2:3', now()),
  ('483c1c41-84c8-50b1-b42f-c6ffbe639fb6', null, 'image', 'generated', 'image/webp', 511470, 'site/images/collection/crimson-transit.webp', 1536, 1024, '3:2', now()),
  ('588b502a-2b8d-55c6-9b2f-24f721d7d263', null, 'image', 'generated', 'image/webp', 538866, 'site/images/collection/birch-whisper.webp', 1254, 1254, '1:1', now()),
  ('dad0b80d-4a2b-5b16-9a6f-2e89afc8689d', null, 'image', 'generated', 'image/webp', 467774, 'site/images/collection/storm-runner.webp', 941, 1672, '9:16', now()),
  ('a20a136e-9bc7-557f-9c53-261b84014c6d', null, 'image', 'generated', 'image/webp', 538176, 'site/images/collection/skyfall-basin.webp', 1672, 941, '16:9', now())
on conflict (id) do nothing;

-- Prepend the new stills on signed-URL installations while preserving all existing entries.
with collection as (
  select $items$[
    {"id": "eclipse-diver", "title": "Eclipse Diver", "category": "Cinematic", "prompt": "Extreme close astronaut portrait in shadow, a blazing solar eclipse reflected in the curved gold visor, tiny Earth below, worn white ceramic suit.", "assetId": "e1509bcc-d72a-52ef-b9d1-03dda17d9c88", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "moss-crown", "title": "Moss Crown", "category": "Cinematic", "prompt": "Majestic bull elk with velvet antlers emerging from mist in a mossy old growth cedar forest, amber shafts of sunrise.", "assetId": "1646a352-8a7b-5a68-b59a-54c1e11582a4", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "tunnel-pursuit", "title": "Tunnel Pursuit", "category": "Cinematic", "prompt": "A silver vintage muscle car powers sideways through a wet tiled tunnel, low tracking camera beside its spinning rear wheel, ruby tail lights and flying sparks.", "assetId": "ec98b214-d5a8-5ff2-8bfb-df231b575939", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "blue-reckoning", "title": "Blue Reckoning", "category": "Cinematic", "prompt": "A towering turquoise tsunami curls above a tiny empty coastal city, aerial cinema view through the translucent wave, luminous white spray.", "assetId": "8fca4c83-b660-52fd-ac8d-75cd9b583ab2", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "rings-of-ice", "title": "Rings of Ice", "category": "Cinematic", "prompt": "A tiny orange research craft threads the immense jagged ice blocks of Saturn\u2019s rings, the pale planet filling the horizon, hard sunlight.", "assetId": "d11408b2-b363-58a9-bd97-e7add9d412ae", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "canopy-acrobat", "title": "Canopy Acrobat", "category": "Cinematic", "prompt": "A red panda clambers headfirst down a mossy branch in a misty Himalayan forest, dewdrops on whiskers, luminous emerald ferns.", "assetId": "5799a373-5eea-552e-8c03-b2875bda5d7d", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "midair-exchange", "title": "Midair Exchange", "category": "Cinematic", "prompt": "An athletic woman in a saffron jacket makes a running leap between two rooftops in Hong Kong at night, full body side profile, realistic parkour action film still.", "assetId": "f9b0882c-eda4-5624-8808-a4b4e60bea3c", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "vermilion-blast", "title": "Vermilion Blast", "category": "Cinematic", "prompt": "Huge practical effects explosion engulfing an abandoned desert airplane hangar, bright orange billowing fireball throwing dark sheet metal silhouettes against the blue sky.", "assetId": "d7418620-9c31-52d9-90a4-307ddfa3cf83", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "europa-beacon", "title": "Europa Beacon", "category": "Cinematic", "prompt": "A solitary glowing research station perched above a deep blue ice fissure on Europa, enormous striped Jupiter rising behind it, tiny rover tracks.", "assetId": "a4afc5eb-f3f6-5fb8-a306-18c3e0b2925d", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "night-scout", "title": "Night Scout", "category": "Cinematic", "prompt": "A great grey owl swoops directly toward the camera between snowy birch trunks at blue hour, brilliant yellow eyes, frost in the air.", "assetId": "a7832501-a144-5cbc-bdd6-5378e3cca20c", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "downhill-rush", "title": "Downhill Rush", "category": "Cinematic", "prompt": "Close follow camera on a downhill longboard racer in a yellow racing suit and full helmet carving a mountain hairpin, glove skimming the asphalt, valley far below.", "assetId": "3d25fc50-4215-54a8-a4b1-53e4dcafe37e", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "ash-cathedral", "title": "Ash Cathedral", "category": "Cinematic", "prompt": "Forked purple volcanic lightning illuminating a colossal ash plume and glowing lava fountains above a black volcanic island at night.", "assetId": "92fe2cf6-9c9f-5e66-992b-fa14b87dfd39", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "photon-sail", "title": "Photon Sail", "category": "Cinematic", "prompt": "An immense folded iridescent solar sail like an origami butterfly catches a white star\u2019s light over a deep violet gas giant, precise aerospace detail.", "assetId": "21704abc-0a90-5b25-9f03-dd66a24d1bf1", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "rainforest-jewel", "title": "Rainforest Jewel", "category": "Cinematic", "prompt": "Extreme macro of a tiny red eyed tree frog clinging to a glossy curled leaf in a Costa Rican rainforest during rain, sapphire bokeh.", "assetId": "4e85d0db-e255-56f1-81b3-3c4122f20853", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "rotor-wash", "title": "Rotor Wash", "category": "Cinematic", "prompt": "Black rescue helicopter banking through a narrow red sandstone canyon at sunrise, rotor wash kicking up dust, telephoto chase scene.", "assetId": "e097458a-4b4f-53fe-8b5a-06017b522e7f", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "white-roar", "title": "White Roar", "category": "Cinematic", "prompt": "Massive blue glacier face collapsing into a fjord in enormous crystalline slabs, gigantic white splash, a tiny empty expedition ship for scale.", "assetId": "6d32b7dc-6147-532a-bfff-31399759548a", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "crimson-transit", "title": "Crimson Transit", "category": "Cinematic", "prompt": "A sleek lunar express train races across the rusty surface of Mars under a huge rising moon, red dust rooster tail, panoramic hard science fiction.", "assetId": "483c1c41-84c8-50b1-b42f-c6ffbe639fb6", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "birch-whisper", "title": "Birch Whisper", "category": "Cinematic", "prompt": "A Eurasian lynx kitten peeks from behind a silver birch trunk, warm autumn forest, intense eyes and tufted ears, intimate wildlife photography.", "assetId": "588b502a-2b8d-55c6-9b2f-24f721d7d263", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "storm-runner", "title": "Storm Runner", "category": "Cinematic", "prompt": "Speedboat racing toward camera through rough waves beneath a massive concrete bridge in Miami at dusk, cobalt hull, vivid spray caught in headlights.", "assetId": "dad0b80d-4a2b-5b16-9a6f-2e89afc8689d", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "skyfall-basin", "title": "Skyfall Basin", "category": "Cinematic", "prompt": "A flaming meteor streaks toward a remote alpine lake, long bright trail reflected in still water, dramatic pine silhouettes and incandescent clouds.", "assetId": "a20a136e-9bc7-557f-9c53-261b84014c6d", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"}
  ]$items$::jsonb as items
)
update public.site_entries as site
set data = jsonb_set(site.data, '{items}', collection.items || coalesce((
  select jsonb_agg(entry order by pos)
  from jsonb_array_elements(site.data -> 'items') with ordinality as existing(entry, pos)
  where not exists (
    select 1 from jsonb_array_elements(collection.items) as added(item)
    where added.item ->> 'assetId' = existing.entry ->> 'assetId'
  )
), '[]'::jsonb)), updated_at = now()
from collection
where site.key = 'explore';
