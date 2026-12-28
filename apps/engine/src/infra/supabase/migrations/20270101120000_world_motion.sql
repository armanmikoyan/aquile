insert into public.media_assets (
  id, owner_user_id, kind, origin, content_type, size_bytes, storage_key, width, height, aspect_ratio, completed_at
) values
  ('9989d782-258e-5bee-9e46-0d781fbb6062', null, 'image', 'generated', 'image/webp', 755846, 'site/images/collection/kyoto-koi.webp', 1024, 1536, '2:3', now()),
  ('1508907a-5b38-5f68-8090-28a2febd3615', null, 'image', 'generated', 'image/webp', 431090, 'site/images/collection/brooklyn-air.webp', 1536, 1024, '3:2', now()),
  ('7262e4f1-2bf8-5e95-9390-1b26ecaee1f7', null, 'image', 'generated', 'image/webp', 608266, 'site/images/collection/porcelain-tide.webp', 1254, 1254, '1:1', now()),
  ('d37830fb-82a0-5934-a2d9-f5808779a29f', null, 'image', 'generated', 'image/webp', 396260, 'site/images/collection/red-line.webp', 940, 1672, '9:16', now()),
  ('2a0c4355-a09b-5bb7-a78d-1c7b59d0ed62', null, 'image', 'generated', 'image/webp', 395390, 'site/images/collection/atlas-drift.webp', 1672, 941, '16:9', now()),
  ('9d3498c6-ab87-5d00-b2cd-8b53d5676026', null, 'image', 'generated', 'image/webp', 565670, 'site/images/collection/petal-storm.webp', 1024, 1536, '2:3', now()),
  ('4ddfa5ea-c3db-5d67-b827-169b2cd4600a', null, 'image', 'generated', 'image/webp', 352074, 'site/images/collection/cloud-break.webp', 1536, 1024, '3:2', now()),
  ('b78f4eab-1aa2-5884-88f7-1a7abc943b03', null, 'image', 'generated', 'image/webp', 487212, 'site/images/collection/midnight-brass.webp', 1254, 1254, '1:1', now()),
  ('9c89bc30-f2fe-5237-92f3-339357c0d273', null, 'image', 'generated', 'image/webp', 472464, 'site/images/collection/frozen-crossing.webp', 941, 1672, '9:16', now()),
  ('7d3dc315-ef7a-5def-ac50-29eceac03486', null, 'image', 'generated', 'image/webp', 768792, 'site/images/collection/paper-moon.webp', 1672, 941, '16:9', now()),
  ('3b95e79f-9d5e-54b2-8fb0-8d5835e18a2c', null, 'image', 'generated', 'image/webp', 624966, 'site/images/collection/glass-gallop.webp', 1024, 1536, '2:3', now()),
  ('0727535c-f482-5aa0-b30f-28213dfac477', null, 'image', 'generated', 'image/webp', 458280, 'site/images/collection/solar-sail.webp', 1536, 1024, '3:2', now()),
  ('6556f330-d861-577b-b606-236e5599757f', null, 'image', 'generated', 'image/webp', 454460, 'site/images/collection/neon-lagos.webp', 1254, 1254, '1:1', now()),
  ('551e5f61-91eb-5410-9774-3b72cb6c125b', null, 'image', 'generated', 'image/webp', 369364, 'site/images/collection/gravity-tango.webp', 941, 1672, '9:16', now()),
  ('7bc8be62-63e0-5969-a5c4-0db3f11bcd33', null, 'image', 'generated', 'image/webp', 704016, 'site/images/collection/lantern-chase.webp', 1672, 941, '16:9', now()),
  ('52a5d0b7-6a52-5a77-b3e4-9aaf4343d0ca', null, 'image', 'generated', 'image/webp', 365294, 'site/images/collection/salt-orbit.webp', 1024, 1536, '2:3', now()),
  ('2bd29ef1-4169-5f85-8fc4-b84d3da19aaf', null, 'image', 'generated', 'image/webp', 676154, 'site/images/collection/reef-express.webp', 1536, 1024, '3:2', now()),
  ('cac53e20-b633-5970-8434-0cbeae1272c6', null, 'image', 'generated', 'image/webp', 459642, 'site/images/collection/ribbon-road.webp', 1254, 1254, '1:1', now()),
  ('68bf3e06-c204-5552-8623-df4214e662fb', null, 'image', 'generated', 'image/webp', 496924, 'site/images/collection/cactus-bloom.webp', 941, 1672, '9:16', now()),
  ('f589fbc1-e00b-5b60-a717-defbdfa0d79e', null, 'image', 'generated', 'image/webp', 364166, 'site/images/collection/aurora-run.webp', 1672, 941, '16:9', now())
on conflict (id) do nothing;

-- Prepend the new stills on signed-URL installations while preserving all existing entries.
with collection as (
  select $items$[
    {"id": "kyoto-koi", "title": "Kyoto Koi", "category": "Cinematic", "prompt": "A gigantic luminous koi swims above a pedestrian in Kyoto at night, rain glinting in lantern light.", "assetId": "9989d782-258e-5bee-9e46-0d781fbb6062", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "brooklyn-air", "title": "Brooklyn Air", "category": "Cinematic", "prompt": "A basketball player in orange sneakers leaps between Brooklyn rooftops at sunset, the ball tack sharp in both hands.", "assetId": "1508907a-5b38-5f68-8090-28a2febd3615", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "porcelain-tide", "title": "Porcelain Tide", "category": "Cinematic", "prompt": "Giant blue and white porcelain koi swim through the air along a Chinese water town canal at dawn, reflections beneath arched stone bridges.", "assetId": "7262e4f1-2bf8-5e95-9390-1b26ecaee1f7", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "red-line", "title": "Red Line", "category": "Cinematic", "prompt": "Anime courier on a red motorcycle crossing a Seoul bridge at sunset beneath giant floating jellyfish.", "assetId": "d37830fb-82a0-5934-a2d9-f5808779a29f", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "atlas-drift", "title": "Atlas Drift", "category": "Cinematic", "prompt": "Blue rally coupe drifting along the crest of a towering wave of sand in Morocco, low panning camera.", "assetId": "2a0c4355-a09b-5bb7-a78d-1c7b59d0ed62", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "petal-storm", "title": "Petal Storm", "category": "Cinematic", "prompt": "A dancer in Jaipur spins thousands of marigolds into a spiral suspended around her in a rose sandstone courtyard.", "assetId": "9d3498c6-ab87-5d00-b2cd-8b53d5676026", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "cloud-break", "title": "Cloud Break", "category": "Cinematic", "prompt": "Brazilian surfer rides a curling cloud above Rio de Janeiro beaches in golden sunlight, telephoto sports shot.", "assetId": "4ddfa5ea-c3db-5d67-b827-169b2cd4600a", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "midnight-brass", "title": "Midnight Brass", "category": "Cinematic", "prompt": "New Orleans jazz trumpeter blowing a flock of glowing gold butterflies into a rainy night, tight candid portrait.", "assetId": "b78f4eab-1aa2-5884-88f7-1a7abc943b03", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "frozen-crossing", "title": "Frozen Crossing", "category": "Cinematic", "prompt": "A red Swiss mountain train curves around a giant floating loop of ice high in the Alps.", "assetId": "9c89bc30-f2fe-5237-92f3-339357c0d273", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "paper-moon", "title": "Paper Moon", "category": "Cinematic", "prompt": "Original anime watercolor film still, a young adult woman in Hanoi cycles over rooftops on a bicycle with paper crane wings under a huge moon.", "assetId": "7d3dc315-ef7a-5def-ac50-29eceac03486", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "glass-gallop", "title": "Glass Gallop", "category": "Cinematic", "prompt": "Translucent glass horse galloping through Istanbul waterfront fish market, sharp low angle, splashing puddles.", "assetId": "3b95e79f-9d5e-54b2-8fb0-8d5835e18a2c", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "solar-sail", "title": "Solar Sail", "category": "Cinematic", "prompt": "A single wooden felucca sailing across rippling golden desert dunes near the pyramids in Egypt, long shadows.", "assetId": "0727535c-f482-5aa0-b30f-28213dfac477", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "neon-lagos", "title": "Neon Lagos", "category": "Cinematic", "prompt": "Nigerian fashion model running through a Lagos street with a cobalt blue gown turning into a flock of blue birds, direct flash.", "assetId": "6556f330-d861-577b-b606-236e5599757f", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "gravity-tango", "title": "Gravity Tango", "category": "Cinematic", "prompt": "A tango couple glides across a mirror-like plaza in Buenos Aires at sunset, their reflections dancing in the clouds.", "assetId": "551e5f61-91eb-5410-9774-3b72cb6c125b", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "lantern-chase", "title": "Lantern Chase", "category": "Cinematic", "prompt": "Chinese wuxia swordswoman leaping between enormous floating lanterns above Chongqing at blue hour, lavish original anime cel art.", "assetId": "7bc8be62-63e0-5969-a5c4-0db3f11bcd33", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "salt-orbit", "title": "Salt Orbit", "category": "Cinematic", "prompt": "A mountain biker rides upside down beneath a floating mirrored sphere on the Bolivian salt flats, dramatic reflection.", "assetId": "52a5d0b7-6a52-5a77-b3e4-9aaf4343d0ca", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "reef-express", "title": "Reef Express", "category": "Cinematic", "prompt": "A humpback whale breezes inches above Sydney commuter ferries throwing ocean spray into warm sunlight.", "assetId": "2bd29ef1-4169-5f85-8fc4-b84d3da19aaf", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "ribbon-road", "title": "Ribbon Road", "category": "Cinematic", "prompt": "Red vintage scooter speeding through Rome as a cobbled street rolls up like a ribbon behind it, tracking shot.", "assetId": "cac53e20-b633-5970-8434-0cbeae1272c6", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "cactus-bloom", "title": "Cactus Bloom", "category": "Cinematic", "prompt": "A giant hummingbird hovering beside a woman selling flowers on a Mexico City street in bright morning light, close candid.", "assetId": "68bf3e06-c204-5552-8623-df4214e662fb", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"},
    {"id": "aurora-run", "title": "Aurora Run", "category": "Cinematic", "prompt": "A husky sprinting toward camera across Icelandic black sand kicking up ribbons of green aurora light, sharp eyes, motion blur.", "assetId": "f589fbc1-e00b-5b60-a717-defbdfa0d79e", "kind": "image", "model": "OpenAI Image", "cost": 0, "createdAt": "Aquile collection"}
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
