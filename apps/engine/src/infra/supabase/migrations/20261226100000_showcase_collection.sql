-- The architecture and racing stills are native 3:2.
alter table public.media_assets
  drop constraint if exists media_assets_aspect_ratio_check,
  add constraint media_assets_aspect_ratio_check
    check (aspect_ratio is null or aspect_ratio in ('21:9', '16:9', '3:2', '4:3', '4:5', '2:3', '1:1', '3:4', '9:16'));

insert into public.media_assets (
  id, owner_user_id, kind, origin, content_type, size_bytes, storage_key, width, height, aspect_ratio, completed_at
) values
  ('d17e2d70-dd34-4987-9727-542f0e737384', null, 'image', 'generated', 'image/webp', 659434, 'site/images/collection/cobalt.webp', 1024, 1536, '2:3', now()),
  ('50a23bf8-77c9-4c48-bd4d-665a4d718a45', null, 'image', 'generated', 'image/webp', 420094, 'site/images/collection/black-shore.webp', 1672, 941, '16:9', now()),
  ('f851167c-566d-4140-b000-5f5fba77fa2d', null, 'image', 'generated', 'image/webp', 488534, 'site/images/collection/kingfisher.webp', 1254, 1254, '1:1', now()),
  ('13d0ffc1-f24f-4d6c-a404-880e8640181d', null, 'image', 'generated', 'image/webp', 464362, 'site/images/collection/alpine-circuit.webp', 1536, 1024, '3:2', now()),
  ('57f79eb6-9350-4818-a50e-5c3f0f355f74', null, 'image', 'generated', 'image/webp', 556918, 'site/images/collection/midnight-drift.webp', 941, 1672, '9:16', now()),
  ('bd12c22e-8618-4921-ba7c-017b3553d0ae', null, 'image', 'generated', 'image/webp', 464090, 'site/images/collection/lantern-trail.webp', 1024, 1536, '2:3', now()),
  ('3a43a492-5109-409f-8712-920a63d896ad', null, 'image', 'generated', 'image/webp', 678198, 'site/images/collection/sandstone.webp', 1536, 1024, '3:2', now()),
  ('41652d8a-5cb2-4b65-a2dc-a64c8411b24e', null, 'image', 'generated', 'image/webp', 709954, 'site/images/collection/harbor-courier.webp', 1024, 1536, '2:3', now()),
  ('6d5a464d-7f8b-442b-9de1-ee871358936d', null, 'image', 'generated', 'image/webp', 604682, 'site/images/collection/breaking-light.webp', 1672, 941, '16:9', now()),
  ('43ade39a-26cc-4402-9c05-1cecccad1d7b', null, 'image', 'generated', 'image/webp', 610918, 'site/images/collection/ice-orchid.webp', 1254, 1254, '1:1', now())
on conflict (id) do nothing;

-- Preserve existing content for installations that use signed media URLs.
with collection as (
  select $items$[
    {"id":"cobalt","title":"Cobalt","prompt":"Vertical 2:3 fashion editorial portrait of an adult Black woman with sculptural silver ear jewelry, wet short hair and cobalt pleated couture collar against luminous tangerine, cyan rim light, tactile film grain.","category":"Fashion","assetId":"d17e2d70-dd34-4987-9727-542f0e737384","kind":"image","model":"OpenAI Image","cost":0,"createdAt":"Aquile collection"},
    {"id":"black-shore","title":"Black Shore","prompt":"Wide 16:9 cinematic science fiction still of a colossal ivory research vessel hovering above Icelandic black sand, tiny orange expedition team, glacial cyan fog, low angle.","category":"Space","assetId":"50a23bf8-77c9-4c48-bd4d-665a4d718a45","kind":"image","model":"OpenAI Image","cost":0,"createdAt":"Aquile collection"},
    {"id":"kingfisher","title":"Kingfisher","prompt":"Square wildlife photograph of a diving kingfisher beneath the waterline, sapphire feathers in sunlight, suspended silver bubbles and deep emerald water.","category":"Nature","assetId":"f851167c-566d-4140-b000-5f5fba77fa2d","kind":"image","model":"OpenAI Image","cost":0,"createdAt":"Aquile collection"},
    {"id":"alpine-circuit","title":"Alpine Circuit","prompt":"Landscape 3:2 motorsport panning photo of a vintage unbranded vermilion endurance racing car speeding through a wet alpine hairpin, dramatic spray, misty teal pines.","category":"Cinematic","assetId":"13d0ffc1-f24f-4d6c-a404-880e8640181d","kind":"image","model":"OpenAI Image","cost":0,"createdAt":"Aquile collection"},
    {"id":"midnight-drift","title":"Midnight Drift","prompt":"Vertical 9:16 surreal fine art photo of a giant luminous moon jellyfish floating between nocturnal apartment towers with warm windows, tiny pedestrian holding yellow umbrella on rain slick street.","category":"Abstract","assetId":"57f79eb6-9350-4818-a50e-5c3f0f355f74","kind":"image","model":"OpenAI Image","cost":0,"createdAt":"Aquile collection"},
    {"id":"lantern-trail","title":"Lantern Trail","prompt":"Vertical 2:3 handcrafted miniature stop motion world, whimsical woolly ivory mountain creature with tiny dark eyes, saffron scarf, carrying a lantern through blue snowy pines, warm bokeh and tangible felt fibers.","category":"Nature","assetId":"bd12c22e-8618-4921-ba7c-017b3553d0ae","kind":"image","model":"OpenAI Image","cost":0,"createdAt":"Aquile collection"},
    {"id":"sandstone","title":"Sandstone","prompt":"Landscape 3:2 architectural photograph of a cantilevered brutalist desert residence carved into rust sandstone, luminous turquoise infinity pool, long afternoon shadows.","category":"City","assetId":"3a43a492-5109-409f-8712-920a63d896ad","kind":"image","model":"OpenAI Image","cost":0,"createdAt":"Aquile collection"},
    {"id":"harbor-courier","title":"Harbor Courier","prompt":"Vertical 2:3 original hand painted anime, an adult courier with scarlet jacket and white helmet sitting on a rooftop ledge looking over a turquoise harbor city at golden hour, billowing clouds, intricate linework.","category":"City","assetId":"41652d8a-5cb2-4b65-a2dc-a64c8411b24e","kind":"image","model":"OpenAI Image","cost":0,"createdAt":"Aquile collection"},
    {"id":"breaking-light","title":"Breaking Light","prompt":"Wide 16:9 contemporary oil painting of three white horses galloping through breaking turquoise waves at sunrise, loose impasto strokes, peach light, deep indigo shadows.","category":"Nature","assetId":"6d5a464d-7f8b-442b-9de1-ee871358936d","kind":"image","model":"OpenAI Image","cost":0,"createdAt":"Aquile collection"},
    {"id":"ice-orchid","title":"Ice Orchid","prompt":"Square luxury studio macro of a single translucent ice blue glass orchid encased in clear melting ice, caustic highlights on midnight blue, exquisite refraction.","category":"Abstract","assetId":"43ade39a-26cc-4402-9c05-1cecccad1d7b","kind":"image","model":"OpenAI Image","cost":0,"createdAt":"Aquile collection"}
  ]$items$::jsonb as items
), fields(key, field) as (values ('home','imageItems'), ('explore','items'))
update public.site_entries as site
set data = jsonb_set(site.data, array[fields.field], collection.items || coalesce((
  select jsonb_agg(entry order by pos)
  from jsonb_array_elements(site.data -> fields.field) with ordinality as existing(entry, pos)
  where not exists (
    select 1 from jsonb_array_elements(collection.items) as added(item)
    where added.item ->> 'assetId' = existing.entry ->> 'assetId'
  )
), '[]'::jsonb)), updated_at = now()
from collection, fields
where site.key = fields.key;
