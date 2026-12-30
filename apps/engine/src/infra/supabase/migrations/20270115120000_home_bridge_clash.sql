update public.site_entries
set data = jsonb_set(jsonb_set(data,
  '{wallColumns,0,0}', $wall${"id":"night-drive","title":"Night Drive","prompt":"Selfie view of a man in a white tank top driving a convertible through a neon city at night, palm trees, glossy streets","kind":"video","category":"City","model":"Aquile Motion Turbo","cost":0.34,"duration":"0:23","createdAt":"14 min ago","assetId":"10000000-0000-4000-8000-000000000071","wallAssetId":"10000000-0000-4000-8000-000000000072","posterAssetId":"10000000-0000-4000-8000-000000000073"}$wall$::jsonb),
  '{videoItems,3}', $bridge${"id":"bridge-clash","title":"Bridge Clash","prompt":"Two sorcerers charging across a rain-slick stone bridge, purple and gold energy in their hands, floating towers beyond","kind":"video","category":"Cinematic","model":"Aquile Motion Pro","cost":0.62,"duration":"0:21","createdAt":"2 min ago","assetId":"10000000-0000-4000-8000-000000000161","wallAssetId":"10000000-0000-4000-8000-000000000161","posterAssetId":"10000000-0000-4000-8000-000000000163"}$bridge$::jsonb),
  updated_at = now()
where key = 'home'
  and data #>> '{wallColumns,0,0,id}' = 'bridge-clash'
  and data #>> '{videoItems,3,id}' = 'sky-platform';

update public.site_entries
set data = jsonb_set(data, '{items}', (
  select coalesce(jsonb_agg(item order by pos), '[]'::jsonb)
  from jsonb_array_elements(data->'items') with ordinality as entries(item,pos)
  where item->>'id' is distinct from 'frontier-motion-13'
)), updated_at = now()
where key = 'explore';
